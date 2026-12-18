import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PaginationParams } from '../common/utils/validation.util';
import { PrismaService } from '../database/prisma.service';

const SENSITIVE_KEY_PATTERN =
  /password|token|secret|passport|bankaccount|accountno|ifsc|hash|credential/i;

export interface RecordAuditParams {
  businessId: string;
  userId?: string | null;
  action: string;
  entity: string;
  entityId: string;
  details?: Record<string, unknown>;
}

/**
 * Recursively removes sensitive fields before writing audit details.
 */
export function sanitizeAuditValue(
  value: Record<string, unknown>,
): Prisma.InputJsonObject {
  const output: Record<string, Prisma.InputJsonValue | null> = {};
  for (const [key, val] of Object.entries(value)) {
    if (SENSITIVE_KEY_PATTERN.test(key)) {
      continue;
    }
    if (val !== undefined) {
      output[key] = sanitizeJsonEntry(val);
    }
  }
  return output;
}

function sanitizeJsonEntry(value: unknown): Prisma.InputJsonValue | null {
  if (value === null) {
    return null;
  }

  if (
    typeof value === 'string' ||
    typeof value === 'number' ||
    typeof value === 'boolean'
  ) {
    return value;
  }

  if (typeof value === 'bigint') {
    return value.toString();
  }

  if (value instanceof Date) {
    return value.toISOString();
  }

  if (Array.isArray(value)) {
    return value.map((item) => sanitizeJsonEntry(item));
  }

  if (typeof value === 'object') {
    return sanitizeAuditValue(value as Record<string, unknown>);
  }

  return null;
}

@Injectable()
export class AuditLogsService {
  constructor(private readonly prisma: PrismaService) {}

  async record(
    tx: Prisma.TransactionClient,
    params: RecordAuditParams,
  ): Promise<void> {
    await tx.auditLog.create({
      data: {
        businessId: params.businessId,
        userId: params.userId ?? null,
        action: params.action,
        entity: params.entity,
        entityId: params.entityId,
        details: sanitizeAuditValue(params.details ?? {}),
      },
    });
  }

  async list(
    businessId: string,
    pagination: PaginationParams,
    filters?: { entity?: string; action?: string },
  ) {
    return this.prisma.runInTenantContext(businessId, async (tx) => {
      const where: Prisma.AuditLogWhereInput = {
        businessId,
        ...(filters?.entity ? { entity: filters.entity } : {}),
        ...(filters?.action ? { action: filters.action } : {}),
      };

      const [items, total] = await Promise.all([
        tx.auditLog.findMany({
          where,
          orderBy: { at: pagination.sortOrder },
          skip: pagination.skip,
          take: pagination.limit,
          include: {
            user: {
              select: { id: true, name: true, email: true },
            },
          },
        }),
        tx.auditLog.count({ where }),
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
}
