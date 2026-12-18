import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { AuthGuard } from '../auth/auth.guard';
import { CurrentTenant } from '../common/decorators/current-tenant.decorator';
import { TenantGuard } from '../common/guards/tenant.guard';
import type { TenantContext } from '../common/interfaces/auth-context.interface';
import { parsePaginationQuery } from '../common/utils/validation.util';
import { AuditLogsService } from './audit-logs.service';

@Controller('audit-logs')
@UseGuards(AuthGuard, TenantGuard)
export class AuditLogsController {
  constructor(private readonly auditLogsService: AuditLogsService) {}

  @Get()
  list(
    @CurrentTenant() tenant: TenantContext,
    @Query() query: Record<string, unknown>,
  ) {
    const pagination = parsePaginationQuery(query);
    const entity =
      typeof query.entity === 'string' && query.entity.trim()
        ? query.entity.trim()
        : undefined;
    const action =
      typeof query.action === 'string' && query.action.trim()
        ? query.action.trim()
        : undefined;

    return this.auditLogsService.list(tenant.businessId, pagination, {
      entity,
      action,
    });
  }
}
