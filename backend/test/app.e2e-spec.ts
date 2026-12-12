import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { MembershipRole, SubscriptionStatus } from '@prisma/client';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from './../src/app.module';
import { configureApp } from './../src/app.setup';
import { AUTH_TOKEN_VERIFIER } from './../src/auth/auth-provider.interface';
import { AppConfigService } from './../src/config/app-config.service';
import { PrismaService } from './../src/database/prisma.service';

const BUSINESS_A_ID = '11111111-1111-4111-8111-111111111111';
const BUSINESS_B_ID = '22222222-2222-4222-8222-222222222222';
const USER_A_ID = '33333333-3333-4333-8333-333333333333';

describe('Hoko Travel API (e2e)', () => {
  let app: INestApplication<App>;
  let subscriptionStatus: SubscriptionStatus;

  beforeEach(async () => {
    subscriptionStatus = SubscriptionStatus.TRIALING;

    const prismaMock = {
      checkHealth: jest.fn().mockResolvedValue({ status: 'up', latencyMs: 1 }),
      runInTenantContext: jest.fn(
        (
          _businessId: string,
          fn: (tx: Record<string, unknown>) => Promise<unknown>,
        ) => {
          return fn({
            client: {
              findMany: jest.fn().mockResolvedValue([]),
              count: jest.fn().mockResolvedValue(0),
            },
            subscription: {
              findUnique: jest.fn().mockResolvedValue({
                status: subscriptionStatus,
                trialEndsAt: new Date(Date.now() + 86400000),
                cloudPlanUntil: null,
              }),
            },
          });
        },
      ),
      membership: {
        findFirst: jest.fn(
          (args: { where: { userId: string; businessId: string } }) => {
            if (
              args.where.userId === USER_A_ID &&
              args.where.businessId === BUSINESS_A_ID
            ) {
              return Promise.resolve({
                businessId: BUSINESS_A_ID,
                role: MembershipRole.OWNER,
              });
            }
            return Promise.resolve(null);
          },
        ),
      },
    };

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(AppConfigService)
      .useValue({
        nodeEnv: 'test',
        port: 3000,
        corsOrigins: ['http://localhost:5173'],
        databaseUrl: 'postgresql://postgres:test@localhost:5432/hoko_travel',
        isProduction: false,
      })
      .overrideProvider(PrismaService)
      .useValue(prismaMock)
      .overrideProvider(AUTH_TOKEN_VERIFIER)
      .useValue({
        verifyBearerToken: jest.fn((token: string) => {
          if (token === 'valid-token-a') {
            return Promise.resolve({
              id: USER_A_ID,
              name: 'User A',
              email: 'usera@example.com',
              sessionId: 'sess-a',
              activeBusinessId: BUSINESS_A_ID,
              emailVerifiedAt: new Date(),
            });
          }
          return Promise.resolve(null);
        }),
      })
      .compile();

    app = moduleFixture.createNestApplication();
    configureApp(app);
    await app.init();
  });

  it('/api/v1/health (GET)', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/v1/health')
      .expect(200);

    expect(res.body).toMatchObject({
      success: true,
      data: {
        status: 'ok',
        service: 'hoko-travel-backend',
        database: { status: 'up', latencyMs: 1 },
      },
    });
  });

  it('rejects unauthenticated requests to protected routes with 401', async () => {
    await request(app.getHttpServer()).get('/api/v1/clients').expect(401);
  });

  it('blocks cross-tenant access when x-business-id targets another business', async () => {
    await request(app.getHttpServer())
      .get('/api/v1/clients')
      .set('Authorization', 'Bearer valid-token-a')
      .set('x-business-id', BUSINESS_B_ID)
      .expect(403);
  });

  it('blocks write operations in READ_ONLY subscription state while allowing reads', async () => {
    subscriptionStatus = SubscriptionStatus.READ_ONLY;

    await request(app.getHttpServer())
      .get('/api/v1/clients')
      .set('Authorization', 'Bearer valid-token-a')
      .expect(200);

    await request(app.getHttpServer())
      .post('/api/v1/clients')
      .set('Authorization', 'Bearer valid-token-a')
      .send({ name: 'Blocked Client' })
      .expect(403);
  });

  afterEach(async () => {
    await app.close();
  });
});
