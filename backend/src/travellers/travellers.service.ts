import { Injectable, NotFoundException } from '@nestjs/common';
import { PaxType, Prisma } from '@prisma/client';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import {
  optionalDate,
  optionalNullableString,
  requireEnum,
  requireObject,
  requireString,
} from '../common/utils/validation.util';
import { PrismaService } from '../database/prisma.service';

const PAX_TYPES = [
  PaxType.ADULT,
  PaxType.CHILD_WITH_BED,
  PaxType.CHILD_WITHOUT_BED,
  PaxType.INFANT,
] as const;

@Injectable()
export class TravellersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditLogs: AuditLogsService,
  ) {}

  async addTraveller(
    businessId: string,
    bookingId: string,
    userId: string,
    rawBody: unknown,
  ) {
    const body = requireObject(rawBody);
    const name = requireString(body.name, 'name', {
      minLength: 2,
      maxLength: 160,
    });
    const paxType = requireEnum(body.paxType, PAX_TYPES, 'paxType');
    const dateOfBirth = optionalDate(body.dateOfBirth, 'dateOfBirth');
    const passportNo = optionalNullableString(body.passportNo, 'passportNo', {
      maxLength: 32,
    });
    const passportExpiry = optionalDate(body.passportExpiry, 'passportExpiry');

    return this.prisma.runInTenantContext(businessId, async (tx) => {
      const booking = await tx.booking.findFirst({
        where: { id: bookingId, businessId, deletedAt: null },
        select: { id: true },
      });
      if (!booking) {
        throw new NotFoundException('Booking not found');
      }

      const traveller = await tx.traveller.create({
        data: {
          businessId,
          bookingId: booking.id,
          name,
          paxType,
          dateOfBirth: dateOfBirth ?? null,
          passportNo: passportNo ?? null,
          passportExpiry: passportExpiry ?? null,
        },
      });

      // Passport details must never be written into audit logs.
      await this.auditLogs.record(tx, {
        businessId,
        userId,
        action: 'TRAVELLER_ADDED',
        entity: 'Traveller',
        entityId: traveller.id,
        details: {
          bookingId: booking.id,
          paxType: traveller.paxType,
        },
      });

      return traveller;
    });
  }

  async updateTraveller(
    businessId: string,
    bookingId: string,
    travellerId: string,
    userId: string,
    rawBody: unknown,
  ) {
    const body = requireObject(rawBody);
    const data: Prisma.TravellerUpdateInput = {};
    const safeChangedFields: string[] = [];

    if (body.name !== undefined) {
      data.name = requireString(body.name, 'name', {
        minLength: 2,
        maxLength: 160,
      });
      safeChangedFields.push('name');
    }
    if (body.paxType !== undefined) {
      data.paxType = requireEnum(body.paxType, PAX_TYPES, 'paxType');
      safeChangedFields.push('paxType');
    }
    if (body.dateOfBirth !== undefined) {
      data.dateOfBirth = optionalDate(body.dateOfBirth, 'dateOfBirth') ?? null;
      safeChangedFields.push('dateOfBirth');
    }
    if (body.passportNo !== undefined) {
      data.passportNo =
        optionalNullableString(body.passportNo, 'passportNo', {
          maxLength: 32,
        }) ?? null;
      safeChangedFields.push('travelDocumentUpdated');
    }
    if (body.passportExpiry !== undefined) {
      data.passportExpiry =
        optionalDate(body.passportExpiry, 'passportExpiry') ?? null;
      if (!safeChangedFields.includes('travelDocumentUpdated')) {
        safeChangedFields.push('travelDocumentUpdated');
      }
    }

    return this.prisma.runInTenantContext(businessId, async (tx) => {
      const existing = await tx.traveller.findFirst({
        where: {
          id: travellerId,
          bookingId,
          businessId,
          deletedAt: null,
        },
      });
      if (!existing) {
        throw new NotFoundException('Traveller not found');
      }

      const updated = await tx.traveller.update({
        where: { id: existing.id },
        data,
      });

      await this.auditLogs.record(tx, {
        businessId,
        userId,
        action: 'TRAVELLER_UPDATED',
        entity: 'Traveller',
        entityId: updated.id,
        details: {
          bookingId,
          changedFields: safeChangedFields,
        },
      });

      return updated;
    });
  }

  async removeTraveller(
    businessId: string,
    bookingId: string,
    travellerId: string,
    userId: string,
  ) {
    return this.prisma.runInTenantContext(businessId, async (tx) => {
      const existing = await tx.traveller.findFirst({
        where: {
          id: travellerId,
          bookingId,
          businessId,
          deletedAt: null,
        },
      });
      if (!existing) {
        throw new NotFoundException('Traveller not found');
      }

      const deletedAt = new Date();
      await tx.traveller.update({
        where: { id: existing.id },
        data: { deletedAt },
      });

      await this.auditLogs.record(tx, {
        businessId,
        userId,
        action: 'TRAVELLER_REMOVED',
        entity: 'Traveller',
        entityId: existing.id,
        details: { bookingId, paxType: existing.paxType },
      });

      return { deleted: true, id: existing.id, deletedAt };
    });
  }
}
