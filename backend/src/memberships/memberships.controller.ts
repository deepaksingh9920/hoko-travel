import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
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
import { MembershipsService } from './memberships.service';

@Controller('memberships')
@UseGuards(AuthGuard, TenantGuard, RolesGuard, SubscriptionGuard)
export class MembershipsController {
  constructor(private readonly membershipsService: MembershipsService) {}

  @Get()
  listMembers(@CurrentTenant() tenant: TenantContext) {
    return this.membershipsService.listMembers(tenant.businessId);
  }

  @Post('invite')
  @Roles(MembershipRole.OWNER)
  inviteMember(
    @CurrentTenant() tenant: TenantContext,
    @CurrentUser() user: AuthenticatedUser,
    @Body() body: unknown,
  ) {
    return this.membershipsService.inviteMember(
      tenant.businessId,
      user.id,
      body,
    );
  }

  @Patch(':id/role')
  @Roles(MembershipRole.OWNER)
  updateRole(
    @CurrentTenant() tenant: TenantContext,
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() body: unknown,
  ) {
    return this.membershipsService.updateRole(
      tenant.businessId,
      user.id,
      id,
      body,
    );
  }

  @Delete(':id')
  @Roles(MembershipRole.OWNER)
  removeMember(
    @CurrentTenant() tenant: TenantContext,
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', new ParseUUIDPipe()) id: string,
  ) {
    return this.membershipsService.removeMember(tenant.businessId, user.id, id);
  }
}
