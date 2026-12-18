import {
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import { Prisma, PrismaClient } from '@prisma/client';
import { AppConfigService } from '../config/app-config.service';

export interface DatabaseHealthResult {
  status: 'up';
  latencyMs: number;
}

@Injectable()
export class PrismaService
  extends PrismaClient
  implements OnModuleInit, OnModuleDestroy
{
  private readonly logger = new Logger(PrismaService.name);

  constructor(config: AppConfigService) {
    super({
      datasources: {
        db: {
          url: config.databaseUrl,
        },
      },
      log: config.isProduction ? ['error', 'warn'] : ['warn', 'error'],
    });
  }

  async onModuleInit(): Promise<void> {
    await this.$connect();
    this.logger.log('Connected to PostgreSQL via Prisma');
  }

  async onModuleDestroy(): Promise<void> {
    await this.$disconnect();
    this.logger.log('Disconnected from PostgreSQL');
  }

  /**
   * Executes a lightweight query to verify active PostgreSQL connectivity.
   */
  async checkHealth(): Promise<DatabaseHealthResult> {
    const start = Date.now();
    await this.$queryRaw`SELECT 1`;
    return {
      status: 'up',
      latencyMs: Date.now() - start,
    };
  }

  /**
   * Sets transaction-local tenant context for PostgreSQL Row-Level Security (RLS).
   */
  async setTenantContext(
    tx: Prisma.TransactionClient,
    businessId: string,
  ): Promise<void> {
    await tx.$executeRaw`SELECT set_config('app.current_business_id', ${businessId}, true)`;
  }

  /**
   * Runs a callback inside a PostgreSQL transaction scoped to the verified businessId.
   */
  async runInTenantContext<T>(
    businessId: string,
    fn: (tx: Prisma.TransactionClient) => Promise<T>,
  ): Promise<T> {
    return this.$transaction(async (tx) => {
      await this.setTenantContext(tx, businessId);
      return fn(tx);
    });
  }
}
