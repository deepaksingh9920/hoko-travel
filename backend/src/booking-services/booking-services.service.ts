import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma, ServiceScope, ServiceType } from '@prisma/client';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import {
  requireEnum,
  requireInt,
  requireObject,
  requireString,
} from '../common/utils/validation.util';
import { PrismaService } from '../database/prisma.service';
import { validateServiceDetails } from './service-details.validator';

const SERVICE_TYPES = [
  ServiceType.FLIGHT,
  ServiceType.VISA,
  ServiceType.PASSPORT,
  ServiceType.HOTEL,
  ServiceType.PACKAGE,
] as const;

const SERVICE_SCOPES = [
  ServiceScope.DOMESTIC,
  ServiceScope.INTERNATIONAL,
] as const;

@Injectable()
export class BookingServicesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditLogs: AuditLogsService,
  ) {}

  async addService(
    businessId: string,
    bookingId: string,
    userId: string,
    rawBody: unknown,
  ) {
    const body = requireObject(rawBody);
    const serviceType = requireEnum(
      body.serviceType,
      SERVICE_TYPES,
      'serviceType',
    );
    const scope = requireEnum(body.scope, SERVICE_SCOPES, 'scope');
    const description = requireString(body.description, 'description', {
      minLength: 2,
      maxLength: 300,
    });
    const details = validateServiceDetails(serviceType, body.details);
    const position =
      body.position !== undefined
        ? requireInt(body.position, 'position', { min: 0, max: 1000 })
        : 0;

    return this.prisma.runInTenantContext(businessId, async (tx) => {
      const booking = await tx.booking.findFirst({
        where: { id: bookingId, businessId, deletedAt: null },
        select: { id: true },
      });
      if (!booking) {
        throw new NotFoundException('Booking not found');
      }

      const service = await tx.bookingService.create({
        data: {
          businessId,
          bookingId: booking.id,
          serviceType,
          scope,
          description,
          details,
          position,
        },
      });

      await this.auditLogs.record(tx, {
        businessId,
        userId,
        action: 'BOOKING_SERVICE_ADDED',
        entity: 'BookingService',
        entityId: service.id,
        details: {
          bookingId: booking.id,
          serviceType,
          scope,
        },
      });

      return service;
    });
  }

  async updateService(
    businessId: string,
    bookingId: string,
    serviceId: string,
    userId: string,
    rawBody: unknown,
  ) {
    const body = requireObject(rawBody);

    return this.prisma.runInTenantContext(businessId, async (tx) => {
      const existing = await tx.bookingService.findFirst({
        where: {
          id: serviceId,
          bookingId,
          businessId,
          deletedAt: null,
        },
      });
      if (!existing) {
        throw new NotFoundException('Booking service not found');
      }

      const nextType =
        body.serviceType !== undefined
          ? requireEnum(body.serviceType, SERVICE_TYPES, 'serviceType')
          : existing.serviceType;

      const data: Prisma.BookingServiceUpdateInput = {};
      if (body.serviceType !== undefined) {
        data.serviceType = nextType;
      }
      if (body.scope !== undefined) {
        data.scope = requireEnum(body.scope, SERVICE_SCOPES, 'scope');
      }
      if (body.description !== undefined) {
        data.description = requireString(body.description, 'description', {
          minLength: 2,
          maxLength: 300,
        });
      }
      if (body.details !== undefined) {
        data.details = validateServiceDetails(nextType, body.details);
      } else if (body.serviceType !== undefined) {
        data.details = validateServiceDetails(nextType, existing.details);
      }
      if (body.position !== undefined) {
        data.position = requireInt(body.position, 'position', {
          min: 0,
          max: 1000,
        });
      }

      const updated = await tx.bookingService.update({
        where: { id: existing.id },
        data,
      });

      await this.auditLogs.record(tx, {
        businessId,
        userId,
        action: 'BOOKING_SERVICE_UPDATED',
        entity: 'BookingService',
        entityId: updated.id,
        details: {
          bookingId,
          serviceType: updated.serviceType,
          scope: updated.scope,
        },
      });

      return updated;
    });
  }

  async deleteService(
    businessId: string,
    bookingId: string,
    serviceId: string,
    userId: string,
  ) {
    return this.prisma.runInTenantContext(businessId, async (tx) => {
      const existing = await tx.bookingService.findFirst({
        where: {
          id: serviceId,
          bookingId,
          businessId,
          deletedAt: null,
        },
      });
      if (!existing) {
        throw new NotFoundException('Booking service not found');
      }

      const deletedAt = new Date();
      await tx.bookingService.update({
        where: { id: existing.id },
        data: { deletedAt },
      });

      await this.auditLogs.record(tx, {
        businessId,
        userId,
        action: 'BOOKING_SERVICE_DELETED',
        entity: 'BookingService',
        entityId: existing.id,
        details: {
          bookingId,
          serviceType: existing.serviceType,
        },
      });

      return { deleted: true, id: existing.id, deletedAt };
    });
  }
}
