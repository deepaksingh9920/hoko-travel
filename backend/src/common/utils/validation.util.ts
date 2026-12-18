import { BadRequestException } from '@nestjs/common';

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_REGEX = /^\+?[0-9]{7,15}$/;
const GSTIN_REGEX = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;
const STATE_CODE_REGEX = /^[0-9]{2}$/;
const IFSC_REGEX = /^[A-Z]{4}0[A-Z0-9]{6}$/;

export interface PaginationParams {
  page: number;
  limit: number;
  skip: number;
  search?: string;
  sortOrder: 'asc' | 'desc';
}

export function requireObject(
  value: unknown,
  label = 'Request body',
): Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw new BadRequestException(`${label} must be a JSON object`);
  }
  return value as Record<string, unknown>;
}

export function requireString(
  value: unknown,
  field: string,
  options?: { minLength?: number; maxLength?: number },
): string {
  if (typeof value !== 'string') {
    throw new BadRequestException(`${field} must be a string`);
  }
  const trimmed = value.trim();
  const minLength = options?.minLength ?? 1;
  const maxLength = options?.maxLength ?? 500;
  if (trimmed.length < minLength) {
    throw new BadRequestException(
      `${field} must be at least ${minLength} character(s)`,
    );
  }
  if (trimmed.length > maxLength) {
    throw new BadRequestException(
      `${field} must be at most ${maxLength} characters`,
    );
  }
  return trimmed;
}

export function optionalString(
  value: unknown,
  field: string,
  options?: { maxLength?: number },
): string | undefined {
  if (value === undefined || value === null || value === '') {
    return undefined;
  }
  if (typeof value !== 'string') {
    throw new BadRequestException(`${field} must be a string`);
  }
  const trimmed = value.trim();
  if (!trimmed) {
    return undefined;
  }
  const maxLength = options?.maxLength ?? 1000;
  if (trimmed.length > maxLength) {
    throw new BadRequestException(
      `${field} must be at most ${maxLength} characters`,
    );
  }
  return trimmed;
}

export function optionalNullableString(
  value: unknown,
  field: string,
  options?: { maxLength?: number },
): string | null | undefined {
  if (value === undefined) {
    return undefined;
  }
  if (value === null || value === '') {
    return null;
  }
  return requireString(value, field, {
    minLength: 1,
    maxLength: options?.maxLength ?? 1000,
  });
}

export function requireUuid(value: unknown, field: string): string {
  const str = requireString(value, field, { minLength: 36, maxLength: 36 });
  if (!UUID_REGEX.test(str)) {
    throw new BadRequestException(`${field} must be a valid UUID`);
  }
  return str;
}

export function optionalUuid(
  value: unknown,
  field: string,
): string | undefined {
  if (value === undefined || value === null || value === '') {
    return undefined;
  }
  return requireUuid(value, field);
}

export function requireEmail(value: unknown, field = 'email'): string {
  const str = requireString(value, field, {
    minLength: 5,
    maxLength: 254,
  }).toLowerCase();
  if (!EMAIL_REGEX.test(str)) {
    throw new BadRequestException(`${field} must be a valid email address`);
  }
  return str;
}

export function optionalEmail(
  value: unknown,
  field = 'email',
): string | null | undefined {
  if (value === undefined) {
    return undefined;
  }
  if (value === null || value === '') {
    return null;
  }
  return requireEmail(value, field);
}

export function optionalPhone(
  value: unknown,
  field = 'phone',
): string | null | undefined {
  if (value === undefined) {
    return undefined;
  }
  if (value === null || value === '') {
    return null;
  }
  const raw = requireString(value, field, { minLength: 7, maxLength: 20 });
  const normalized = raw.replace(/[\s\-()]/g, '');
  if (!PHONE_REGEX.test(normalized)) {
    throw new BadRequestException(
      `${field} must be a valid phone number (7 to 15 digits, optional leading +)`,
    );
  }
  return normalized;
}

export function optionalGstin(
  value: unknown,
  field = 'gstin',
): string | null | undefined {
  if (value === undefined) {
    return undefined;
  }
  if (value === null || value === '') {
    return null;
  }
  const normalized = requireString(value, field, {
    minLength: 15,
    maxLength: 15,
  }).toUpperCase();
  if (!GSTIN_REGEX.test(normalized)) {
    throw new BadRequestException(
      `${field} must be a valid 15-character Indian GSTIN`,
    );
  }
  return normalized;
}

export function optionalStateCode(
  value: unknown,
  field = 'stateCode',
): string | null | undefined {
  if (value === undefined) {
    return undefined;
  }
  if (value === null || value === '') {
    return null;
  }
  const str = requireString(value, field, { minLength: 2, maxLength: 2 });
  if (!STATE_CODE_REGEX.test(str)) {
    throw new BadRequestException(
      `${field} must be a 2-digit Indian GST state code`,
    );
  }
  return str;
}

export function optionalIfsc(
  value: unknown,
  field = 'bankIfsc',
): string | null | undefined {
  if (value === undefined) {
    return undefined;
  }
  if (value === null || value === '') {
    return null;
  }
  const str = requireString(value, field, {
    minLength: 11,
    maxLength: 11,
  }).toUpperCase();
  if (!IFSC_REGEX.test(str)) {
    throw new BadRequestException(`${field} must be a valid 11-character IFSC`);
  }
  return str;
}

export function requireInt(
  value: unknown,
  field: string,
  options?: { min?: number; max?: number },
): number {
  if (typeof value !== 'number' || !Number.isInteger(value)) {
    throw new BadRequestException(`${field} must be an integer`);
  }
  const min = options?.min ?? Number.MIN_SAFE_INTEGER;
  const max = options?.max ?? Number.MAX_SAFE_INTEGER;
  if (value < min || value > max) {
    throw new BadRequestException(`${field} must be between ${min} and ${max}`);
  }
  return value;
}

export function optionalBoolean(
  value: unknown,
  field: string,
): boolean | undefined {
  if (value === undefined) {
    return undefined;
  }
  if (typeof value !== 'boolean') {
    throw new BadRequestException(`${field} must be a boolean`);
  }
  return value;
}

export function requireDate(value: unknown, field: string): Date {
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    return value;
  }
  if (typeof value !== 'string' || !value.trim()) {
    throw new BadRequestException(`${field} must be a valid ISO date string`);
  }
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    throw new BadRequestException(`${field} must be a valid ISO date string`);
  }
  return parsed;
}

export function optionalDate(
  value: unknown,
  field: string,
): Date | null | undefined {
  if (value === undefined) {
    return undefined;
  }
  if (value === null || value === '') {
    return null;
  }
  return requireDate(value, field);
}

export function requireEnum<T extends string>(
  value: unknown,
  allowed: readonly T[],
  field: string,
): T {
  if (typeof value !== 'string' || !allowed.includes(value as T)) {
    throw new BadRequestException(
      `${field} must be one of: ${allowed.join(', ')}`,
    );
  }
  return value as T;
}

export function parsePaginationQuery(
  query: Record<string, unknown>,
): PaginationParams {
  const rawPage = query.page !== undefined ? Number(query.page) : 1;
  const rawLimit = query.limit !== undefined ? Number(query.limit) : 20;

  const page = Number.isInteger(rawPage) && rawPage >= 1 ? rawPage : 1;
  const limit =
    Number.isInteger(rawLimit) && rawLimit >= 1 && rawLimit <= 100
      ? rawLimit
      : 20;

  const search =
    typeof query.search === 'string' && query.search.trim()
      ? query.search.trim()
      : undefined;

  const sortOrder = query.sortOrder === 'asc' ? 'asc' : 'desc';

  return {
    page,
    limit,
    skip: (page - 1) * limit,
    search,
    sortOrder,
  };
}
