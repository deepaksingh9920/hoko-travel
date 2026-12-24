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
import { PaymentsService } from './payments.service';

@Controller()
@UseGuards(AuthGuard, TenantGuard, RolesGuard, SubscriptionGuard)
export class PaymentsController {
  constructor(private readonly paymentsService: PaymentsService) {}

  @Post('invoices/:id/payments')
  recordPayment(
    @CurrentTenant() tenant: TenantContext,
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', new ParseUUIDPipe()) invoiceId: string,
    @Body() body: unknown,
    @Headers('idempotency-key') idempotencyKey?: string,
  ) {
    return this.paymentsService.recordPayment(
      tenant.businessId,
      invoiceId,
      user.id,
      body,
      idempotencyKey,
    );
  }

  @Get('invoices/:id/payments')
  listInvoicePayments(
    @CurrentTenant() tenant: TenantContext,
    @Param('id', new ParseUUIDPipe()) invoiceId: string,
  ) {
    return this.paymentsService.listInvoicePayments(
      tenant.businessId,
      invoiceId,
    );
  }

  @Post('payments/:id/void')
  @Roles(MembershipRole.OWNER)
  @HttpCode(HttpStatus.OK)
  voidPayment(
    @CurrentTenant() tenant: TenantContext,
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', new ParseUUIDPipe()) paymentId: string,
    @Body() body?: unknown,
  ) {
    return this.paymentsService.voidPayment(
      tenant.businessId,
      paymentId,
      user.id,
      body,
    );
  }
}
