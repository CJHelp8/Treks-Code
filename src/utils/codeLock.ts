export const MAX_LOCK_HASH_LENGTH = 200;
export const MAX_LOCK_PASSWORD_LENGTH = 64;

const PBKDF2_ITERATIONS = 100000;
const SALT_BYTES = 16;
const HASH_PREFIX = 'pbkdf2_sha256';

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function hexToBytes(hex: string): Uint8Array | null {
  if (hex.length === 0 || hex.length % 2 !== 0 || !/^[0-9a-f]+$/i.test(hex)) {
    return null;
  }
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < out.length; i += 1) {
    out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

function constantTimeEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) {
    diff |= a[i] ^ b[i];
  }
  return diff === 0;
}

async function derivePbkdf2Bits(
  password: string,
  salt: Uint8Array,
  iterations: number
): Promise<Uint8Array> {
  const encoder = new TextEncoder();
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    encoder.encode(password),
    'PBKDF2',
    false,
    ['deriveBits']
  );
  const derivedBuffer = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: salt as BufferSource,
      iterations,
      hash: 'SHA-256',
    },
    keyMaterial,
    256
  );
  return new Uint8Array(derivedBuffer);
}

export function hasLockPassword(lockPasswordHash?: string | null): boolean {
  return typeof lockPasswordHash === 'string' && lockPasswordHash.trim().length > 0;
}

export function sanitizeLockPasswordHash(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > MAX_LOCK_HASH_LENGTH) return '';
  const parts = trimmed.split('$');
  if (parts.length !== 4 || parts[0] !== HASH_PREFIX) return '';
  return trimmed;
}

export async function hashLockPassword(password: string): Promise<string> {
  const trimmed = password.slice(0, MAX_LOCK_PASSWORD_LENGTH);
  if (!trimmed) return '';

  const salt = new Uint8Array(SALT_BYTES);
  crypto.getRandomValues(salt);
  const derived = await derivePbkdf2Bits(trimmed, salt, PBKDF2_ITERATIONS);
  return `${HASH_PREFIX}$${PBKDF2_ITERATIONS}$${bytesToHex(salt)}$${bytesToHex(derived)}`;
}

export async function verifyLockPassword(
  password: string,
  storedHash: string
): Promise<boolean> {
  const safeStored = sanitizeLockPasswordHash(storedHash);
  if (!safeStored) return false;

  const parts = safeStored.split('$');
  if (parts.length !== 4) return false;

  const iterations = Number.parseInt(parts[1], 10);
  const salt = hexToBytes(parts[2]);
  const expected = hexToBytes(parts[3]);

  if (
    !Number.isFinite(iterations) ||
    iterations < 10000 ||
    iterations > 500000 ||
    !salt ||
    !expected
  ) {
    return false;
  }

  const candidate = await derivePbkdf2Bits(
    password.slice(0, MAX_LOCK_PASSWORD_LENGTH),
    salt,
    iterations
  );
  return constantTimeEqual(candidate, expected);
}
