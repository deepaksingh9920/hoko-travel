import { Injectable } from '@nestjs/common';
import { DocumentSeries, Prisma } from '@prisma/client';

export interface AllocateNumberParams {
  businessId: string;
  series: DocumentSeries;
  prefix: string;
  documentDate: Date;
  timezone: string;
  financialYearStartMonth: number;
}

export function getIndianFinancialYear(
  documentDate: Date,
  timezone = 'Asia/Kolkata',
  financialYearStartMonth = 4,
): string {
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: timezone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  const parts = formatter.formatToParts(documentDate);
  const yearPart = parts.find((p) => p.type === 'year')?.value;
  const monthPart = parts.find((p) => p.type === 'month')?.value;

  const year = yearPart ? Number(yearPart) : documentDate.getUTCFullYear();
  const month = monthPart ? Number(monthPart) : documentDate.getUTCMonth() + 1;

  const startYear = month >= financialYearStartMonth ? year : year - 1;
  const endYearShort = String((startYear + 1) % 100).padStart(2, '0');
  return `${startYear}-${endYearShort}`;
}

@Injectable()
export class DocumentNumberingService {
  /**
   * Atomically increments and allocates the next document number inside
   * the active PostgreSQL transaction. Concurrency-safe and rolls back on failure.
   */
  async allocateNextNumber(
    tx: Prisma.TransactionClient,
    params: AllocateNumberParams,
  ): Promise<{ number: string; financialYear: string; sequence: number }> {
    const financialYear = getIndianFinancialYear(
      params.documentDate,
      params.timezone,
      params.financialYearStartMonth,
    );

    const rows = await tx.$queryRaw<Array<{ lastNumber: number }>>`
      INSERT INTO "NumberCounter" ("businessId", "series", "financialYear", "lastNumber")
      VALUES (${params.businessId}::uuid, ${params.series}::"DocumentSeries", ${financialYear}, 1)
      ON CONFLICT ("businessId", "series", "financialYear")
      DO UPDATE SET "lastNumber" = "NumberCounter"."lastNumber" + 1
      RETURNING "lastNumber"
    `;

    const sequence = rows[0]?.lastNumber;
    if (!sequence) {
      throw new Error('Failed to allocate document sequence number');
    }

    const padded = String(sequence).padStart(4, '0');
    const cleanPrefix = params.prefix.trim().toUpperCase();
    return {
      number: `${cleanPrefix}/${financialYear}/${padded}`,
      financialYear,
      sequence,
    };
  }
}
