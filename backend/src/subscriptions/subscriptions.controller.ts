import { Controller, Get, UseGuards } from '@nestjs/common';
import { AuthGuard } from '../auth/auth.guard';
import { CurrentTenant } from '../common/decorators/current-tenant.decorator';
import { TenantGuard } from '../common/guards/tenant.guard';
import type { TenantContext } from '../common/interfaces/auth-context.interface';
import { SubscriptionsService } from './subscriptions.service';

@Controller('subscriptions')
@UseGuards(AuthGuard, TenantGuard)
export class SubscriptionsController {
  constructor(private readonly subscriptionsService: SubscriptionsService) {}

  @Get('current')
  getCurrent(@CurrentTenant() tenant: TenantContext) {
    return this.subscriptionsService.getCurrentSubscription(tenant.businessId);
  }

  @Get('purchases')
  listPurchases(@CurrentTenant() tenant: TenantContext) {
    return this.subscriptionsService.listPurchases(tenant.businessId);
  }
}
