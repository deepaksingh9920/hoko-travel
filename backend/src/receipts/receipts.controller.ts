import {
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Query,
  UseGuards,
} from '@nestjs/common';
import { AuthGuard } from '../auth/auth.guard';
import { CurrentTenant } from '../common/decorators/current-tenant.decorator';
import { TenantGuard } from '../common/guards/tenant.guard';
import type { TenantContext } from '../common/interfaces/auth-context.interface';
import { parsePaginationQuery } from '../common/utils/validation.util';
import { ReceiptsService } from './receipts.service';

@Controller('receipts')
@UseGuards(AuthGuard, TenantGuard)
export class ReceiptsController {
  constructor(private readonly receiptsService: ReceiptsService) {}

  @Get()
  list(
    @CurrentTenant() tenant: TenantContext,
    @Query() query: Record<string, unknown>,
  ) {
    return this.receiptsService.list(
      tenant.businessId,
      parsePaginationQuery(query),
    );
  }

  @Get(':paymentId')
  getByPaymentId(
    @CurrentTenant() tenant: TenantContext,
    @Param('paymentId', new ParseUUIDPipe()) paymentId: string,
  ) {
    return this.receiptsService.getByPaymentId(tenant.businessId, paymentId);
  }
}
