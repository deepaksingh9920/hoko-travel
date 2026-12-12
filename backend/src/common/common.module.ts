import { Global, Module } from '@nestjs/common';
import { RolesGuard } from './guards/roles.guard';
import { SubscriptionGuard } from './guards/subscription.guard';
import { TenantGuard } from './guards/tenant.guard';

@Global()
@Module({
  providers: [TenantGuard, RolesGuard, SubscriptionGuard],
  exports: [TenantGuard, RolesGuard, SubscriptionGuard],
})
export class CommonModule {}
