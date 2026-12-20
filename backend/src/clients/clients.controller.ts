import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { AuthGuard } from '../auth/auth.guard';
import { CurrentTenant } from '../common/decorators/current-tenant.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { MembershipRole } from '@prisma/client';
import { Roles } from '../common/decorators/roles.decorator';
import { RolesGuard } from '../common/guards/roles.guard';
import { SubscriptionGuard } from '../common/guards/subscription.guard';
import { TenantGuard } from '../common/guards/tenant.guard';
import type {
  AuthenticatedUser,
  TenantContext,
} from '../common/interfaces/auth-context.interface';
import { parsePaginationQuery } from '../common/utils/validation.util';
import { ClientsService } from './clients.service';

@Controller('clients')
@UseGuards(AuthGuard, TenantGuard, RolesGuard, SubscriptionGuard)
export class ClientsController {
  constructor(private readonly clientsService: ClientsService) {}

  @Post()
  create(
    @CurrentTenant() tenant: TenantContext,
    @CurrentUser() user: AuthenticatedUser,
    @Body() body: unknown,
  ) {
    return this.clientsService.create(tenant.businessId, user.id, body);
  }

  @Get()
  list(
    @CurrentTenant() tenant: TenantContext,
    @Query() query: Record<string, unknown>,
  ) {
    return this.clientsService.list(
      tenant.businessId,
      parsePaginationQuery(query),
    );
  }

  @Get(':id')
  getById(
    @CurrentTenant() tenant: TenantContext,
    @Param('id', new ParseUUIDPipe()) id: string,
  ) {
    return this.clientsService.getById(tenant.businessId, id);
  }

  @Patch(':id')
  update(
    @CurrentTenant() tenant: TenantContext,
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() body: unknown,
  ) {
    return this.clientsService.update(tenant.businessId, user.id, id, body);
  }

  @Roles(MembershipRole.OWNER)
  @Delete(':id')
  remove(
    @CurrentTenant() tenant: TenantContext,
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', new ParseUUIDPipe()) id: string,
  ) {
    return this.clientsService.softDelete(tenant.businessId, user.id, id);
  }
}
