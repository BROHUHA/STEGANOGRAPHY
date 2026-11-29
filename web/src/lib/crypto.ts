/**
 * Password-based encryption compatible with core/encryption.py
 * Format: base64(16-byte salt + urlsafe_base64(Fernet token))
 * Fernet token: 0x80 | 8-byte timestamp | 16-byte IV | AES-128-CBC ciphertext | 32-byte HMAC-SHA256
 */

const ITERATIONS = 100_000;
const SALT_LEN = 16;

function toBase64(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function fromBase64(b64: string): Uint8Array {
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function toUrlSafeBase64(bytes: Uint8Array): string {
  return toBase64(bytes).replace(/\+/g, '-').replace(/\//g, '_');
}

function fromUrlSafeBase64(b64: string): Uint8Array {
  const norm = b64.replace(/-/g, '+').replace(/_/g, '/');
  const pad = norm.length % 4 === 0 ? '' : '='.repeat(4 - (norm.length % 4));
  return fromBase64(norm + pad);
}

async function deriveFernetKeys(password: string, salt: Uint8Array) {
  const enc = new TextEncoder();
  const baseKey = await crypto.subtle.importKey(
    'raw',
    enc.encode(password),
    'PBKDF2',
    false,
    ['deriveBits']
  );

  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt: salt as BufferSource, iterations: ITERATIONS, hash: 'SHA-256' },
    baseKey,
    256
  );

  const keyBytes = new Uint8Array(bits);
  const signingKey = await crypto.subtle.importKey(
    'raw',
    keyBytes.slice(0, 16),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign', 'verify']
  );
  const encryptionKey = await crypto.subtle.importKey(
    'raw',
    keyBytes.slice(16, 32),
    { name: 'AES-CBC' },
    false,
    ['encrypt', 'decrypt']
  );

  return { signingKey, encryptionKey };
}

export async function encryptMessage(message: string, password: string): Promise<string> {
  const salt = crypto.getRandomValues(new Uint8Array(SALT_LEN));
  const { signingKey, encryptionKey } = await deriveFernetKeys(password, salt);

  const iv = crypto.getRandomValues(new Uint8Array(16));
  const plaintext = new TextEncoder().encode(message);
  const ciphertext = new Uint8Array(
    await crypto.subtle.encrypt({ name: 'AES-CBC', iv }, encryptionKey, plaintext)
  );

  const timestampSec = BigInt(Math.floor(Date.now() / 1000));
  const payload = new Uint8Array(1 + 8 + 16 + ciphertext.length);
  payload[0] = 0x80;
  const view = new DataView(payload.buffer);
  view.setBigUint64(1, timestampSec, false);
  payload.set(iv, 9);
  payload.set(ciphertext, 25);

  const hmac = new Uint8Array(await crypto.subtle.sign('HMAC', signingKey, payload));
  const tokenBytes = new Uint8Array(payload.length + hmac.length);
  tokenBytes.set(payload, 0);
  tokenBytes.set(hmac, payload.length);

  const fernetAscii = new TextEncoder().encode(toUrlSafeBase64(tokenBytes));
  const combined = new Uint8Array(salt.length + fernetAscii.length);
  combined.set(salt, 0);
  combined.set(fernetAscii, salt.length);

  return toBase64(combined);
}

export async function decryptMessage(encryptedMessage: string, password: string): Promise<string> {
  try {
    const data = fromBase64(encryptedMessage.trim());
    if (data.length < SALT_LEN + 57) {
      throw new Error('Invalid payload');
    }

    const salt = data.slice(0, SALT_LEN);
    const fernetAscii = new TextDecoder().decode(data.slice(SALT_LEN));
    const tokenBytes = fromUrlSafeBase64(fernetAscii);

    if (tokenBytes.length < 57 || tokenBytes[0] !== 0x80) {
      throw new Error('Invalid token');
    }

    const { signingKey, encryptionKey } = await deriveFernetKeys(password, salt);
    const payload = tokenBytes.slice(0, tokenBytes.length - 32);
    const hmac = tokenBytes.slice(tokenBytes.length - 32);

    const valid = await crypto.subtle.verify('HMAC', signingKey, hmac, payload);
    if (!valid) {
      throw new Error('HMAC mismatch');
    }

    const iv = payload.slice(9, 25);
    const ciphertext = payload.slice(25);
    const plaintext = await crypto.subtle.decrypt({ name: 'AES-CBC', iv }, encryptionKey, ciphertext);

    return new TextDecoder().decode(plaintext);
  } catch {
    throw new Error('Incorrect password or corrupted data');
  }
}

const PLAIN_PREFIX = '__PLAIN__:';

export async function protectPayload(payload: string, password: string): Promise<string> {
  if (!password) {
    return `${PLAIN_PREFIX}${payload}`;
  }
  return encryptMessage(payload, password);
}

export async function unprotectPayload(stored: string, password: string): Promise<string> {
  if (stored.startsWith(PLAIN_PREFIX)) {
    return stored.slice(PLAIN_PREFIX.length);
  }
  if (!password) {
    throw new Error('This payload is password-protected. Please enter the password.');
  }
  return decryptMessage(stored, password);
}

export function getPasswordStrength(password: string): {
  label: string;
  score: number;
  color: string;
} {
  if (!password) return { label: 'Optional (None)', score: 0, color: 'bg-zinc-600' };
  let score = 0;
  if (password.length >= 4) score += 1;
  if (password.length >= 8) score += 1;
  if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score += 1;
  if (/\d/.test(password)) score += 1;
  if (/[^A-Za-z0-9]/.test(password)) score += 1;

  if (score <= 1) return { label: 'Weak', score: 25, color: 'bg-rose-500' };
  if (score <= 3) return { label: 'Fair', score: 55, color: 'bg-amber-500' };
  if (score === 4) return { label: 'Strong', score: 80, color: 'bg-emerald-500' };
  return { label: 'Very Strong', score: 100, color: 'bg-cyan-500' };
}
