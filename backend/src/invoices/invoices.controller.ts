import {
  Body,
  Controller,
  Get,
  Headers,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { InvoiceDocType } from '@prisma/client';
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
  requireEnum,
} from '../common/utils/validation.util';
import { InvoicesService } from './invoices.service';

@Controller()
@UseGuards(AuthGuard, TenantGuard, RolesGuard, SubscriptionGuard)
export class InvoicesController {
  constructor(private readonly invoicesService: InvoicesService) {}

  @Get('tax-rules')
  getTaxRules(@Query('version') version?: string) {
    return this.invoicesService.getTaxRules(version);
  }

  @Post('bookings/:bookingId/invoices')
  createForBooking(
    @CurrentTenant() tenant: TenantContext,
    @CurrentUser() user: AuthenticatedUser,
    @Param('bookingId', new ParseUUIDPipe()) bookingId: string,
    @Body() body: unknown,
    @Headers('idempotency-key') idempotencyKey?: string,
  ) {
    return this.invoicesService.createForBooking(
      tenant.businessId,
      bookingId,
      user.id,
      body,
      idempotencyKey,
    );
  }

  @Get('invoices')
  list(
    @CurrentTenant() tenant: TenantContext,
    @Query() query: Record<string, unknown>,
  ) {
    const pagination = parsePaginationQuery(query);
    const docType =
      query.docType !== undefined
        ? requireEnum(
            query.docType,
            [InvoiceDocType.PROFORMA, InvoiceDocType.TAX_INVOICE],
            'docType',
          )
        : undefined;
    const bookingId = optionalUuid(query.bookingId, 'bookingId');
    const clientId = optionalUuid(query.clientId, 'clientId');

    return this.invoicesService.list(tenant.businessId, pagination, {
      docType,
      bookingId,
      clientId,
    });
  }

  @Get('invoices/:id')
  getById(
    @CurrentTenant() tenant: TenantContext,
    @Param('id', new ParseUUIDPipe()) id: string,
  ) {
    return this.invoicesService.getById(tenant.businessId, id);
  }

  @Post('invoices/:id/convert')
  @HttpCode(HttpStatus.OK)
  convert(
    @CurrentTenant() tenant: TenantContext,
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() body?: unknown,
  ) {
    return this.invoicesService.convertProformaToTaxInvoice(
      tenant.businessId,
      id,
      user.id,
      body,
    );
  }

  @Post('invoices/:id/cancel')
  @HttpCode(HttpStatus.OK)
  cancel(
    @CurrentTenant() tenant: TenantContext,
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', new ParseUUIDPipe()) id: string,
  ) {
    return this.invoicesService.cancel(tenant.businessId, id, user.id);
  }
}
