// Client-side end-to-end encryption for report documents.
// The server (Firestore) only ever stores ciphertext; neither the Firebase
// project owner nor anyone with database access can read report content
// without the user's passphrase or Recovery Key.
//
// Design: a random AES-256 "data key" encrypts the report itself. The data
// key is then wrapped (encrypted) twice — once with a key derived from the
// user's passphrase, once with a key derived from a randomly generated
// Recovery Key — so either secret can unlock the same document.

export type Sealed = { iv: string; ct: string };
export type Envelope = {
  v: 1;
  salt: string;
  recoverySalt: string;
  wrappedKey: Sealed;
  wrappedKeyRecovery: Sealed;
  data: Sealed;
  updatedAt: string;
};

const PBKDF2_ITERATIONS = 210_000;
const RECOVERY_KEY_BYTES = 20; // 160 bits
const CROCKFORD = '0123456789ABCDEFGHJKMNPQRSTVWXYZ'; // no I, L, O, U — avoids transcription errors

function toBase64(bytes: ArrayBuffer | Uint8Array): string {
  const arr = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  let binary = '';
  for (const b of arr) binary += String.fromCharCode(b);
  return btoa(binary);
}
function fromBase64(value: string): Uint8Array<ArrayBuffer> {
  const binary = atob(value);
  const bytes = new Uint8Array(new ArrayBuffer(binary.length));
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

async function deriveWrappingKey(secret: string, salt: BufferSource): Promise<CryptoKey> {
  const material = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt, iterations: PBKDF2_ITERATIONS, hash: 'SHA-256' },
    material,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  );
}

async function sealBytes(key: CryptoKey, plain: BufferSource): Promise<Sealed> {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, plain);
  return { iv: toBase64(iv), ct: toBase64(ct) };
}
async function openBytes(key: CryptoKey, sealed: Sealed): Promise<ArrayBuffer> {
  try {
    return await crypto.subtle.decrypt({ name: 'AES-GCM', iv: fromBase64(sealed.iv) }, key, fromBase64(sealed.ct));
  } catch {
    throw new WrongSecretError();
  }
}

export class WrongSecretError extends Error {
  constructor() { super('รหัสผ่านหรือ Recovery Key ไม่ถูกต้อง'); this.name = 'WrongSecretError'; }
}

export function generateRecoveryKey(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(RECOVERY_KEY_BYTES));
  let chars = '';
  for (const b of bytes) chars += CROCKFORD[b % CROCKFORD.length];
  return (chars.match(/.{1,4}/g) ?? [chars]).join('-');
}

async function generateDataKey(): Promise<CryptoKey> {
  return crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, true, ['encrypt', 'decrypt']);
}
async function exportRawKey(key: CryptoKey): Promise<ArrayBuffer> { return crypto.subtle.exportKey('raw', key); }
async function importRawKey(raw: ArrayBuffer): Promise<CryptoKey> {
  return crypto.subtle.importKey('raw', raw, { name: 'AES-GCM', length: 256 }, true, ['encrypt', 'decrypt']);
}

export async function createEnvelope(passphrase: string, plaintext: unknown): Promise<{ envelope: Envelope; dataKey: CryptoKey; recoveryKey: string }> {
  const dataKey = await generateDataKey();
  const recoveryKey = generateRecoveryKey();
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const recoverySalt = crypto.getRandomValues(new Uint8Array(16));
  const [passKek, recoveryKek] = await Promise.all([
    deriveWrappingKey(passphrase, salt),
    deriveWrappingKey(recoveryKey, recoverySalt),
  ]);
  const rawKey = await exportRawKey(dataKey);
  const [wrappedKey, wrappedKeyRecovery, data] = await Promise.all([
    sealBytes(passKek, rawKey),
    sealBytes(recoveryKek, rawKey),
    sealBytes(dataKey, new TextEncoder().encode(JSON.stringify(plaintext))),
  ]);
  return {
    envelope: { v: 1, salt: toBase64(salt), recoverySalt: toBase64(recoverySalt), wrappedKey, wrappedKeyRecovery, data, updatedAt: new Date().toISOString() },
    dataKey,
    recoveryKey,
  };
}

export async function unlockWithPassphrase(envelope: Envelope, passphrase: string): Promise<CryptoKey> {
  const kek = await deriveWrappingKey(passphrase, fromBase64(envelope.salt));
  const raw = await openBytes(kek, envelope.wrappedKey);
  return importRawKey(raw);
}

export async function unlockWithRecoveryKey(envelope: Envelope, recoveryKey: string): Promise<CryptoKey> {
  const kek = await deriveWrappingKey(recoveryKey.trim().toUpperCase(), fromBase64(envelope.recoverySalt));
  const raw = await openBytes(kek, envelope.wrappedKeyRecovery);
  return importRawKey(raw);
}

export async function rewrapWithPassphrase(dataKey: CryptoKey, newPassphrase: string): Promise<Pick<Envelope, 'salt' | 'wrappedKey'>> {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const kek = await deriveWrappingKey(newPassphrase, salt);
  const wrappedKey = await sealBytes(kek, await exportRawKey(dataKey));
  return { salt: toBase64(salt), wrappedKey };
}

export async function regenerateRecoveryKey(dataKey: CryptoKey): Promise<{ recoveryKey: string; recoverySalt: string; wrappedKeyRecovery: Sealed }> {
  const recoveryKey = generateRecoveryKey();
  const recoverySalt = crypto.getRandomValues(new Uint8Array(16));
  const kek = await deriveWrappingKey(recoveryKey, recoverySalt);
  const wrappedKeyRecovery = await sealBytes(kek, await exportRawKey(dataKey));
  return { recoveryKey, recoverySalt: toBase64(recoverySalt), wrappedKeyRecovery };
}

export async function encryptData(dataKey: CryptoKey, plaintext: unknown): Promise<Sealed> {
  return sealBytes(dataKey, new TextEncoder().encode(JSON.stringify(plaintext)));
}

export async function decryptData<T>(dataKey: CryptoKey, sealed: Sealed): Promise<T> {
  const raw = await openBytes(dataKey, sealed);
  return JSON.parse(new TextDecoder().decode(raw)) as T;
}
