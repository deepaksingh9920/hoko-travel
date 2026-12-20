import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import {
  optionalEmail,
  optionalGstin,
  optionalNullableString,
  optionalPhone,
  optionalStateCode,
  PaginationParams,
  requireObject,
  requireString,
} from '../common/utils/validation.util';
import { PrismaService } from '../database/prisma.service';

@Injectable()
export class ClientsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditLogs: AuditLogsService,
  ) {}

  async create(businessId: string, userId: string, rawBody: unknown) {
    const body = requireObject(rawBody);
    const name = requireString(body.name, 'name', {
      minLength: 2,
      maxLength: 160,
    });
    const phone = optionalPhone(body.phone);
    const email = optionalEmail(body.email);
    const gstin = optionalGstin(body.gstin);
    const stateCode =
      optionalStateCode(body.stateCode) ?? (gstin ? gstin.slice(0, 2) : null);
    const address = optionalNullableString(body.address, 'address');

    return this.prisma.runInTenantContext(businessId, async (tx) => {
      if (phone || email) {
        const existing = await tx.client.findFirst({
          where: {
            businessId,
            deletedAt: null,
            OR: [
              ...(phone ? [{ phone }] : []),
              ...(email ? [{ email }] : []),
            ],
          },
          select: { id: true, name: true },
        });
        if (existing) {
          throw new ConflictException('A client with this email or phone already exists.');
        }
      }
      const client = await tx.client.create({
        data: {
          businessId,
          name,
          phone: phone ?? null,
          email: email ?? null,
          gstin: gstin ?? null,
          stateCode,
          address: address ?? null,
        },
      });

      await this.auditLogs.record(tx, {
        businessId,
        userId,
        action: 'CLIENT_CREATED',
        entity: 'Client',
        entityId: client.id,
        details: {
          name: client.name,
          hasGstin: Boolean(client.gstin),
        },
      });

      return client;
    });
  }

  async list(businessId: string, pagination: PaginationParams) {
    return this.prisma.runInTenantContext(businessId, async (tx) => {
      const where: Prisma.ClientWhereInput = {
        businessId,
        deletedAt: null,
        ...(pagination.search
          ? {
              OR: [
                {
                  name: {
                    contains: pagination.search,
                    mode: 'insensitive',
                  },
                },
                {
                  phone: {
                    contains: pagination.search,
                    mode: 'insensitive',
                  },
                },
                {
                  email: {
                    contains: pagination.search,
                    mode: 'insensitive',
                  },
                },
                {
                  gstin: {
                    contains: pagination.search,
                    mode: 'insensitive',
                  },
                },
              ],
            }
          : {}),
      };

      const [items, total] = await Promise.all([
        tx.client.findMany({
          where,
          orderBy: { createdAt: pagination.sortOrder },
          skip: pagination.skip,
          take: pagination.limit,
        }),
        tx.client.count({ where }),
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

  async getById(businessId: string, clientId: string) {
    return this.prisma.runInTenantContext(businessId, async (tx) => {
      const client = await tx.client.findFirst({
        where: { id: clientId, businessId, deletedAt: null },
        include: {
          bookings: {
            where: { businessId, deletedAt: null },
            orderBy: { createdAt: 'desc' },
            take: 10,
          },
        },
      });

      if (!client) {
        throw new NotFoundException('Client not found');
      }

      return client;
    });
  }

  async update(
    businessId: string,
    userId: string,
    clientId: string,
    rawBody: unknown,
  ) {
    const body = requireObject(rawBody);
    const data: Prisma.ClientUpdateInput = {};
    const changedFields: string[] = [];

    if (body.name !== undefined) {
      data.name = requireString(body.name, 'name', {
        minLength: 2,
        maxLength: 160,
      });
      changedFields.push('name');
    }
    if (body.phone !== undefined) {
      data.phone = optionalPhone(body.phone) ?? null;
      changedFields.push('phone');
    }
    if (body.email !== undefined) {
      data.email = optionalEmail(body.email) ?? null;
      changedFields.push('email');
    }
    if (body.gstin !== undefined) {
      const gstin = optionalGstin(body.gstin);
      data.gstin = gstin ?? null;
      if (gstin && body.stateCode === undefined) {
        data.stateCode = gstin.slice(0, 2);
      }
      changedFields.push('gstin');
    }
    if (body.stateCode !== undefined) {
      data.stateCode = optionalStateCode(body.stateCode) ?? null;
      changedFields.push('stateCode');
    }
    if (body.address !== undefined) {
      data.address = optionalNullableString(body.address, 'address') ?? null;
      changedFields.push('address');
    }

    return this.prisma.runInTenantContext(businessId, async (tx) => {
      const existing = await tx.client.findFirst({
        where: { id: clientId, businessId, deletedAt: null },
      });
      if (!existing) {
        throw new NotFoundException('Client not found');
      }

      const updated = await tx.client.update({
        where: { id: existing.id },
        data,
      });

      await this.auditLogs.record(tx, {
        businessId,
        userId,
        action: 'CLIENT_UPDATED',
        entity: 'Client',
        entityId: updated.id,
        details: { changedFields },
      });

      return updated;
    });
  }

  async softDelete(businessId: string, userId: string, clientId: string) {
    return this.prisma.runInTenantContext(businessId, async (tx) => {
      const existing = await tx.client.findFirst({
        where: { id: clientId, businessId, deletedAt: null },
      });
      if (!existing) {
        throw new NotFoundException('Client not found');
      }

      const deletedAt = new Date();
      await tx.client.update({
        where: { id: existing.id },
        data: { deletedAt },
      });

      await this.auditLogs.record(tx, {
        businessId,
        userId,
        action: 'CLIENT_DELETED',
        entity: 'Client',
        entityId: existing.id,
        details: { name: existing.name },
      });

      return { deleted: true, id: existing.id, deletedAt };
    });
  }
}
