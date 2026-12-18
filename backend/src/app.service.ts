import {
  Injectable,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import { AppConfigService } from './config/app-config.service';
import { DatabaseHealthResult, PrismaService } from './database/prisma.service';

export interface HealthStatus {
  status: 'ok';
  service: 'hoko-travel-backend';
  environment: string;
  database: DatabaseHealthResult;
}

@Injectable()
export class AppService {
  private readonly logger = new Logger(AppService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly config: AppConfigService,
  ) {}

  async getHealth(): Promise<HealthStatus> {
    try {
      const database = await this.prisma.checkHealth();
      return {
        status: 'ok',
        service: 'hoko-travel-backend',
        environment: this.config.nodeEnv,
        database,
      };
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Unknown database error';
      this.logger.error(`Database health check failed: ${message}`);
      throw new ServiceUnavailableException('Database connection unavailable');
    }
  }
}
