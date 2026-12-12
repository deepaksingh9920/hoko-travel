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
import { TravellersService } from './travellers.service';

@Controller('bookings/:bookingId/travellers')
@UseGuards(AuthGuard, TenantGuard, RolesGuard, SubscriptionGuard)
export class TravellersController {
  constructor(private readonly travellersService: TravellersService) {}

  @Post()
  addTraveller(
    @CurrentTenant() tenant: TenantContext,
    @CurrentUser() user: AuthenticatedUser,
    @Param('bookingId', new ParseUUIDPipe()) bookingId: string,
    @Body() body: unknown,
  ) {
    return this.travellersService.addTraveller(
      tenant.businessId,
      bookingId,
      user.id,
      body,
    );
  }

  @Patch(':id')
  updateTraveller(
    @CurrentTenant() tenant: TenantContext,
    @CurrentUser() user: AuthenticatedUser,
    @Param('bookingId', new ParseUUIDPipe()) bookingId: string,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() body: unknown,
  ) {
    return this.travellersService.updateTraveller(
      tenant.businessId,
      bookingId,
      id,
      user.id,
      body,
    );
  }

  @Delete(':id')
  removeTraveller(
    @CurrentTenant() tenant: TenantContext,
    @CurrentUser() user: AuthenticatedUser,
    @Param('bookingId', new ParseUUIDPipe()) bookingId: string,
    @Param('id', new ParseUUIDPipe()) id: string,
  ) {
    return this.travellersService.removeTraveller(
      tenant.businessId,
      bookingId,
      id,
      user.id,
    );
  }
}
