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
import { RolesGuard } from '../common/guards/roles.guard';
import { SubscriptionGuard } from '../common/guards/subscription.guard';
import { TenantGuard } from '../common/guards/tenant.guard';
import type {
  AuthenticatedUser,
  TenantContext,
} from '../common/interfaces/auth-context.interface';
import {
  optionalUuid,
  parsePaginationQuery,
} from '../common/utils/validation.util';
import { BookingsService } from './bookings.service';

@Controller('bookings')
@UseGuards(AuthGuard, TenantGuard, RolesGuard, SubscriptionGuard)
export class BookingsController {
  constructor(private readonly bookingsService: BookingsService) {}

  @Post()
  create(
    @CurrentTenant() tenant: TenantContext,
    @CurrentUser() user: AuthenticatedUser,
    @Body() body: unknown,
  ) {
    return this.bookingsService.create(tenant.businessId, user.id, body);
  }

  @Get()
  list(
    @CurrentTenant() tenant: TenantContext,
    @Query() query: Record<string, unknown>,
  ) {
    const pagination = parsePaginationQuery(query);
    const clientId = optionalUuid(query.clientId, 'clientId');
    const upcoming = query.upcoming === 'true';

    return this.bookingsService.list(tenant.businessId, pagination, {
      clientId,
      upcoming,
    });
  }

  @Get(':id')
  getById(
    @CurrentTenant() tenant: TenantContext,
    @Param('id', new ParseUUIDPipe()) id: string,
  ) {
    return this.bookingsService.getById(tenant.businessId, id);
  }

  @Patch(':id')
  update(
    @CurrentTenant() tenant: TenantContext,
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() body: unknown,
  ) {
    return this.bookingsService.update(tenant.businessId, user.id, id, body);
  }

  @Delete(':id')
  remove(
    @CurrentTenant() tenant: TenantContext,
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', new ParseUUIDPipe()) id: string,
  ) {
    return this.bookingsService.softDelete(tenant.businessId, user.id, id);
  }
}
