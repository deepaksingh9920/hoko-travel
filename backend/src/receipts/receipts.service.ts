import { Injectable, NotFoundException } from '@nestjs/common';
import { PaginationParams } from '../common/utils/validation.util';
import { PrismaService } from '../database/prisma.service';

@Injectable()
export class ReceiptsService {
  constructor(private readonly prisma: PrismaService) {}

  async list(businessId: string, pagination: PaginationParams) {
    return this.prisma.runInTenantContext(businessId, async (tx) => {
      const where = {
        businessId,
        ...(pagination.search
          ? {
              OR: [
                {
                  receiptNumber: {
                    contains: pagination.search,
                    mode: 'insensitive' as const,
                  },
                },
                {
                  invoice: {
                    number: {
                      contains: pagination.search,
                      mode: 'insensitive' as const,
                    },
                  },
                },
              ],
            }
          : {}),
      };

      const [items, total] = await Promise.all([
        tx.payment.findMany({
          where,
          orderBy: { paymentDate: pagination.sortOrder },
          skip: pagination.skip,
          take: pagination.limit,
          include: {
            invoice: {
              select: {
                id: true,
                number: true,
                docType: true,
                total: true,
                client: { select: { id: true, name: true, phone: true } },
              },
            },
          },
        }),
        tx.payment.count({ where }),
      ]);

      return {
        items,
        meta: {
          page: pagination.page,
          limit: pagination.limit,
          total,
          totalPages: Math.max(1, Math.ceil(total / pagination.limit)),
        },
      };
    });
  }

  async getByPaymentId(businessId: string, paymentId: string) {
    return this.prisma.runInTenantContext(businessId, async (tx) => {
      const payment = await tx.payment.findFirst({
        where: { id: paymentId, businessId },
        include: {
          business: {
            select: {
              id: true,
              name: true,
              gstin: true,
              address: true,
              phone: true,
              email: true,
              logo: true,
              upiId: true,
            },
          },
          invoice: {
            select: {
              id: true,
              number: true,
              docType: true,
              invoiceDate: true,
              total: true,
              currency: true,
              client: {
                select: {
                  id: true,
                  name: true,
                  phone: true,
                  email: true,
                  address: true,
                  gstin: true,
                },
              },
              booking: {
                select: {
                  id: true,
                  title: true,
                  destination: true,
                },
              },
            },
          },
        },
      });

      if (!payment) {
        throw new NotFoundException('Receipt not found');
      }

      return {
        receiptNumber: payment.receiptNumber,
        paymentDate: payment.paymentDate,
        amount: payment.amount,
        currency: payment.currency,
        mode: payment.mode,
        reference: payment.reference,
        note: payment.note,
        voidedAt: payment.voidedAt,
        business: payment.business,
        invoice: payment.invoice,
      };
    });
  }
}
