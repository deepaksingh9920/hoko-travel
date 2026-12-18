import { Module } from '@nestjs/common';
import { DocumentNumberingService } from './document-numbering.service';
import { InvoicesController } from './invoices.controller';
import { InvoicesService } from './invoices.service';

@Module({
  controllers: [InvoicesController],
  providers: [InvoicesService, DocumentNumberingService],
  exports: [InvoicesService, DocumentNumberingService],
})
export class InvoicesModule {}
