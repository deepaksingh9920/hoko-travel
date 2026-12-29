import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import {
  optionalDate,
  optionalNullableString,
  optionalUuid,
  PaginationParams,
  requireDate,
  requireObject,
  requireString,
  requireUuid,
} from '../common/utils/validation.util';
import { PrismaService } from '../database/prisma.service';

interface InvoiceMoneyRow {
  total: number;
  cancelledAt: Date | null;
  payments: { amount: number }[];
}

/** Frontend contract: booking money aggregates (non-cancelled, non-void). */
function moneyTotals(invoices: InvoiceMoneyRow[]) {
  let totalInvoicedPaise = 0;
  let totalPaidPaise = 0;
  for (const inv of invoices) {
    if (inv.cancelledAt) continue;
    totalInvoicedPaise += inv.total;
    totalPaidPaise += inv.payments.reduce((s, p) => s + p.amount, 0);
  }
  return {
    totalInvoicedPaise,
    totalPaidPaise,
    balanceDuePaise: Math.max(0, totalInvoicedPaise - totalPaidPaise),
  };
}

function optionalPaise(
  value: unknown,
  field: string,
): number | null | undefined {
  if (value === undefined) return undefined;
  if (value === null || value === '') return null;
  if (typeof value !== 'number' || !Number.isInteger(value)) {
    throw new BadRequestException(`${field} must be an integer`);
  }
  if (value < 0 || value > 2_000_000_000) {
    throw new BadRequestException(`${field} must be between 0 and 2000000000`);
  }
  return value;
}

@Injectable()
export class BookingsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditLogs: AuditLogsService,
  ) {}

  async create(businessId: string, userId: string, rawBody: unknown) {
    const body = requireObject(rawBody);
    const clientId = requireUuid(body.clientId, 'clientId');
    const title = requireString(body.title, 'title', {
      minLength: 2,
      maxLength: 200,
    });
    const destination = optionalNullableString(body.destination, 'destination');
    const travelStart = requireDate(body.travelStart, 'travelStart');
    const travelEnd = optionalDate(body.travelEnd, 'travelEnd');
    const notes = optionalNullableString(body.notes, 'notes', {
      maxLength: 4000,
    });
    const amountChargedPaise = optionalPaise(
      body.amountChargedPaise,
      'amountChargedPaise',
    );
    const advanceReceivedPaise = optionalPaise(
      body.advanceReceivedPaise,
      'advanceReceivedPaise',
    );

    if (
      travelStart &&
      travelEnd &&
      travelEnd.getTime() < travelStart.getTime()
    ) {
      throw new BadRequestException(
        'travelEnd cannot be earlier than travelStart',
      );
    }

    return this.prisma.runInTenantContext(businessId, async (tx) => {
      const client = await tx.client.findFirst({
        where: { id: clientId, businessId, deletedAt: null },
        select: { id: true, name: true },
      });
      if (!client) {
        throw new NotFoundException('Client not found in this business');
      }

      const booking = await tx.booking.create({
        data: {
          businessId,
          clientId: client.id,
          title,
          destination: destination ?? null,
          travelStart,
          travelEnd: travelEnd ?? null,
          notes: notes ?? null,
          ...(amountChargedPaise !== undefined ? { amountChargedPaise } : {}),
          ...(advanceReceivedPaise !== undefined
            ? { advanceReceivedPaise }
            : {}),
        },
        include: {
          client: {
            select: { id: true, name: true, phone: true, email: true },
          },
        },
      });

      await this.auditLogs.record(tx, {
        businessId,
        userId,
        action: 'BOOKING_CREATED',
        entity: 'Booking',
        entityId: booking.id,
        details: {
          clientId: client.id,
          title: booking.title,
          destination: booking.destination,
        },
      });

      return booking;
    });
  }

  async list(
    businessId: string,
    pagination: PaginationParams,
    filters?: { clientId?: string; upcoming?: boolean },
  ) {
    return this.prisma.runInTenantContext(businessId, async (tx) => {
      const now = new Date();
      const where: Prisma.BookingWhereInput = {
        businessId,
        deletedAt: null,
        ...(filters?.clientId ? { clientId: filters.clientId } : {}),
        ...(filters?.upcoming ? { travelStart: { gte: now } } : {}),
        ...(pagination.search
          ? {
              OR: [
                {
                  title: {
                    contains: pagination.search,
                    mode: 'insensitive',
                  },
                },
                {
                  destination: {
                    contains: pagination.search,
                    mode: 'insensitive',
                  },
                },
                {
                  client: {
                    name: {
                      contains: pagination.search,
                      mode: 'insensitive',
                    },
                  },
                },
              ],
            }
          : {}),
      };

      const [items, total] = await Promise.all([
        tx.booking.findMany({
          where,
          orderBy: { createdAt: pagination.sortOrder },
          skip: pagination.skip,
          take: pagination.limit,
          include: {
            client: {
              select: { id: true, name: true, phone: true, email: true },
            },
            _count: {
              select: {
                travellers: { where: { deletedAt: null } },
                services: { where: { deletedAt: null } },
                invoices: true,
              },
            },
            invoices: {
              where: { cancelledAt: null },
              select: {
                total: true,
                cancelledAt: true,
                payments: {
                  where: { voidedAt: null },
                  select: { amount: true },
                },
              },
            },
          },
        }),
        tx.booking.count({ where }),
      ]);

      return {
        items: items.map(({ invoices, ...booking }) => ({
          ...booking,
          ...moneyTotals(invoices),
        })),
        meta: {
          page: pagination.page,
          limit: pagination.limit,
          total,
          totalPages: Math.max(1, Math.ceil(total / pagination.limit)),
        },
      };
    });
  }

  async getById(businessId: string, bookingId: string) {
    return this.prisma.runInTenantContext(businessId, async (tx) => {
      const booking = await tx.booking.findFirst({
        where: { id: bookingId, businessId, deletedAt: null },
        include: {
          client: true,
          travellers: {
            where: { businessId, deletedAt: null },
            orderBy: { createdAt: 'asc' },
          },
          services: {
            where: { businessId, deletedAt: null },
            orderBy: [{ position: 'asc' }, { createdAt: 'asc' }],
          },
          invoices: {
            where: { businessId },
            orderBy: { createdAt: 'desc' },
            include: {
              payments: {
                where: { voidedAt: null },
                select: { amount: true },
              },
            },
          },
        },
      });

      if (!booking) {
        throw new NotFoundException('Booking not found');
      }

      return { ...booking, ...moneyTotals(booking.invoices) };
    });
  }

  async update(
    businessId: string,
    userId: string,
    bookingId: string,
    rawBody: unknown,
  ) {
    const body = requireObject(rawBody);
    const data: Prisma.BookingUpdateInput = {};
    const changedFields: string[] = [];

    const newClientId = optionalUuid(body.clientId, 'clientId');
    if (body.title !== undefined) {
      data.title = requireString(body.title, 'title', {
        minLength: 2,
        maxLength: 200,
      });
      changedFields.push('title');
    }
    if (body.destination !== undefined) {
      data.destination =
        optionalNullableString(body.destination, 'destination') ?? null;
      changedFields.push('destination');
    }
    if (body.travelStart !== undefined) {
      data.travelStart = optionalDate(body.travelStart, 'travelStart') ?? null;
      changedFields.push('travelStart');
    }
    if (body.travelEnd !== undefined) {
      data.travelEnd = optionalDate(body.travelEnd, 'travelEnd') ?? null;
      changedFields.push('travelEnd');
    }
    if (body.notes !== undefined) {
      data.notes =
        optionalNullableString(body.notes, 'notes', { maxLength: 4000 }) ??
        null;
      changedFields.push('notes');
    }
    if (body.amountChargedPaise !== undefined) {
      data.amountChargedPaise =
        optionalPaise(body.amountChargedPaise, 'amountChargedPaise') ?? null;
      changedFields.push('amountChargedPaise');
    }
    if (body.advanceReceivedPaise !== undefined) {
      data.advanceReceivedPaise =
        optionalPaise(body.advanceReceivedPaise, 'advanceReceivedPaise') ??
        null;
      changedFields.push('advanceReceivedPaise');
    }

    return this.prisma.runInTenantContext(businessId, async (tx) => {
      const existing = await tx.booking.findFirst({
        where: { id: bookingId, businessId, deletedAt: null },
      });
      if (!existing) {
        throw new NotFoundException('Booking not found');
      }

      if (newClientId) {
        const client = await tx.client.findFirst({
          where: { id: newClientId, businessId, deletedAt: null },
          select: { id: true },
        });
        if (!client) {
          throw new NotFoundException('Client not found in this business');
        }
        data.client = { connect: { id: newClientId } };
        changedFields.push('clientId');
      }

      const effectiveStart =
        data.travelStart !== undefined
          ? (data.travelStart as Date | null)
          : existing.travelStart;
      const effectiveEnd =
        data.travelEnd !== undefined
          ? (data.travelEnd as Date | null)
          : existing.travelEnd;
      if (
        effectiveStart &&
        effectiveEnd &&
        effectiveEnd.getTime() < effectiveStart.getTime()
      ) {
        throw new BadRequestException(
          'travelEnd cannot be earlier than travelStart',
        );
      }

      const updated = await tx.booking.update({
        where: { id: existing.id },
        data,
        include: {
          client: {
            select: { id: true, name: true, phone: true, email: true },
          },
        },
      });

      await this.auditLogs.record(tx, {
        businessId,
        userId,
        action: 'BOOKING_UPDATED',
        entity: 'Booking',
        entityId: updated.id,
        details: { changedFields },
      });

      return updated;
    });
  }

  async softDelete(businessId: string, userId: string, bookingId: string) {
    return this.prisma.runInTenantContext(businessId, async (tx) => {
      const existing = await tx.booking.findFirst({
        where: { id: bookingId, businessId, deletedAt: null },
        select: { id: true, travelStart: true, title: true },
      });
      if (!existing) throw new NotFoundException('Booking not found');
      if (existing.travelStart && existing.travelStart.getTime() < Date.now()) {
        throw new BadRequestException(
          'Past travel bookings cannot be deleted.',
        );
      }
      const deleted = await tx.booking.update({
        where: { id: existing.id },
        data: { deletedAt: new Date() },
        select: { id: true },
      });
      await this.auditLogs.record(tx, {
        businessId,
        userId,
        action: 'BOOKING_DELETED',
        entity: 'Booking',
        entityId: existing.id,
        details: { title: existing.title },
      });
      return deleted;
    });
  }
}
