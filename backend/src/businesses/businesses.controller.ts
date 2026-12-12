import { Body, Controller, Get, Patch, Post, UseGuards } from '@nestjs/common';
import { MembershipRole } from '@prisma/client';
import { AuthGuard } from '../auth/auth.guard';
import { CurrentTenant } from '../common/decorators/current-tenant.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { RolesGuard } from '../common/guards/roles.guard';
import { SubscriptionGuard } from '../common/guards/subscription.guard';
import { TenantGuard } from '../common/guards/tenant.guard';
import type {
  AuthenticatedUser,
  TenantContext,
} from '../common/interfaces/auth-context.interface';
import { BusinessesService } from './businesses.service';

@Controller('businesses')
@UseGuards(AuthGuard)
export class BusinessesController {
  constructor(private readonly businessesService: BusinessesService) {}

  @Get()
  listMyBusinesses(@CurrentUser() user: AuthenticatedUser) {
    return this.businessesService.listMyBusinesses(user.id);
  }

  @Post()
  createBusiness(
    @CurrentUser() user: AuthenticatedUser,
    @Body() body: unknown,
  ) {
    return this.businessesService.createBusiness(user, body);
  }

  @Get('current')
  @UseGuards(TenantGuard)
  getCurrentBusiness(@CurrentTenant() tenant: TenantContext) {
    return this.businessesService.getCurrentBusiness(tenant.businessId);
  }

  @Patch('current')
  @UseGuards(TenantGuard, RolesGuard, SubscriptionGuard)
  @Roles(MembershipRole.OWNER)
  updateCurrentBusiness(
    @CurrentTenant() tenant: TenantContext,
    @CurrentUser() user: AuthenticatedUser,
    @Body() body: unknown,
  ) {
    return this.businessesService.updateCurrentBusiness(
      tenant.businessId,
      user.id,
      body,
    );
  }
}
