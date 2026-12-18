import {
  Body,
  Controller,
  Delete,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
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
import { BookingServicesService } from './booking-services.service';

@Controller('bookings/:bookingId/services')
@UseGuards(AuthGuard, TenantGuard, RolesGuard, SubscriptionGuard)
export class BookingServicesController {
  constructor(
    private readonly bookingServicesService: BookingServicesService,
  ) {}

  @Post()
  addService(
    @CurrentTenant() tenant: TenantContext,
    @CurrentUser() user: AuthenticatedUser,
    @Param('bookingId', new ParseUUIDPipe()) bookingId: string,
    @Body() body: unknown,
  ) {
    return this.bookingServicesService.addService(
      tenant.businessId,
      bookingId,
      user.id,
      body,
    );
  }

  @Patch(':id')
  updateService(
    @CurrentTenant() tenant: TenantContext,
    @CurrentUser() user: AuthenticatedUser,
    @Param('bookingId', new ParseUUIDPipe()) bookingId: string,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() body: unknown,
  ) {
    return this.bookingServicesService.updateService(
      tenant.businessId,
      bookingId,
      id,
      user.id,
      body,
    );
  }

  @Delete(':id')
  deleteService(
    @CurrentTenant() tenant: TenantContext,
    @CurrentUser() user: AuthenticatedUser,
    @Param('bookingId', new ParseUUIDPipe()) bookingId: string,
    @Param('id', new ParseUUIDPipe()) id: string,
  ) {
    return this.bookingServicesService.deleteService(
      tenant.businessId,
      bookingId,
      id,
      user.id,
    );
  }
}
