import {
  createHash,
  randomBytes,
  scryptSync,
  timingSafeEqual,
} from 'node:crypto';

const SALT_BYTES = 16;
const KEY_LENGTH = 64;

export function hashPassword(plainText: string): string {
  const salt = randomBytes(SALT_BYTES).toString('hex');
  const derived = scryptSync(plainText, salt, KEY_LENGTH).toString('hex');
  return `scrypt:${salt}:${derived}`;
}

export function verifyPassword(plainText: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 3 || parts[0] !== 'scrypt') {
    return false;
  }

  const [, salt, hexHash] = parts;
  if (!salt || !hexHash) {
    return false;
  }

  const expected = Buffer.from(hexHash, 'hex');
  const actual = scryptSync(plainText, salt, expected.length);
  if (expected.length !== actual.length) {
    return false;
  }

  return timingSafeEqual(expected, actual);
}

export function generateOpaqueToken(prefix = 'ht'): {
  token: string;
  tokenHash: string;
} {
  const raw = randomBytes(32).toString('base64url');
  const token = `${prefix}_${raw}`;
  return {
    token,
    tokenHash: hashOpaqueToken(token),
  };
}

export function hashOpaqueToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}
