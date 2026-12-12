import { ServiceUnavailableException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { AppConfigService } from './config/app-config.service';
import { PrismaService } from './database/prisma.service';

describe('AppController', () => {
  let appController: AppController;
  let checkHealthMock: jest.Mock;

  beforeEach(async () => {
    checkHealthMock = jest
      .fn()
      .mockResolvedValue({ status: 'up', latencyMs: 2 });

    const moduleRef: TestingModule = await Test.createTestingModule({
      controllers: [AppController],
      providers: [
        AppService,
        {
          provide: PrismaService,
          useValue: { checkHealth: checkHealthMock },
        },
        {
          provide: AppConfigService,
          useValue: { nodeEnv: 'test' },
        },
      ],
    }).compile();

    appController = moduleRef.get<AppController>(AppController);
  });

  describe('getHealth', () => {
    it('should return healthy database status', async () => {
      const result = await appController.getHealth();
      expect(result).toEqual({
        status: 'ok',
        service: 'hoko-travel-backend',
        environment: 'test',
        database: { status: 'up', latencyMs: 2 },
      });
    });

    it('should throw ServiceUnavailableException when database check fails', async () => {
      checkHealthMock.mockRejectedValueOnce(new Error('Connection refused'));
      await expect(appController.getHealth()).rejects.toThrow(
        ServiceUnavailableException,
      );
    });
  });
});
