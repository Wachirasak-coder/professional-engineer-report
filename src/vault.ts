import type { Report } from './data';

export type EncryptedReport = {
  version: 2;
  ciphertext: string;
  iv: string;
  passphraseSalt: string;
  passphraseWrappedKey: string;
  passphraseIv: string;
  recoveryWrappedKey: string;
  recoveryIv: string;
  updatedAt: string;
};
export type CloudReport = Report | EncryptedReport;
export type VaultKey = { key: CryptoKey; metadata: Pick<EncryptedReport, 'version' | 'passphraseSalt' | 'passphraseWrappedKey' | 'passphraseIv' | 'recoveryWrappedKey' | 'recoveryIv'> };

const encoder = new TextEncoder();
const decoder = new TextDecoder();
const iterations = 600_000;
const randomBytes = (length: number) => crypto.getRandomValues(new Uint8Array(length));
const aad = (uid: string, purpose: string) => encoder.encode(`professional-engineer-report:v2:${uid}:${purpose}`);

function base64(bytes: Uint8Array): string {
  let binary = '';
  for (let offset = 0; offset < bytes.length; offset += 32768) {
    binary += String.fromCharCode(...bytes.subarray(offset, offset + 32768));
  }
  return btoa(binary);
}

function unbase64(value: string): Uint8Array {
  return Uint8Array.from(atob(value), char => char.charCodeAt(0));
}

function bytes(value: ArrayBuffer): Uint8Array {
  return new Uint8Array(value);
}

async function importAes(raw: Uint8Array): Promise<CryptoKey> {
  return crypto.subtle.importKey('raw', raw as BufferSource, 'AES-GCM', false, ['encrypt', 'decrypt']);
}

async function passphraseKey(passphrase: string, salt: Uint8Array): Promise<CryptoKey> {
  const material = await crypto.subtle.importKey('raw', encoder.encode(passphrase), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt: salt as BufferSource, iterations, hash: 'SHA-256' },
    material, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt'],
  );
}

async function wrap(rawKey: Uint8Array, wrappingKey: CryptoKey, uid: string, purpose: string) {
  const iv = randomBytes(12);
  const wrapped = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv, additionalData: aad(uid, purpose) }, wrappingKey, rawKey as BufferSource,
  );
  return { wrapped: base64(bytes(wrapped)), iv: base64(iv) };
}

async function unwrap(wrapped: string, iv: string, wrappingKey: CryptoKey, uid: string, purpose: string) {
  return bytes(await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: unbase64(iv) as BufferSource, additionalData: aad(uid, purpose) },
    wrappingKey, unbase64(wrapped) as BufferSource,
  ));
}

function recoveryString(raw: Uint8Array): string {
  return `R1-${base64(raw).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '')}`;
}

function parseRecovery(value: string): Uint8Array {
  const compact = value.trim().replaceAll(' ', '');
  if (!compact.startsWith('R1-')) throw new Error('รูปแบบ Recovery Key ไม่ถูกต้อง');
  const encoded = compact.slice(3).replaceAll('-', '+').replaceAll('_', '/');
  const raw = unbase64(encoded.padEnd(Math.ceil(encoded.length / 4) * 4, '='));
  if (raw.length !== 32) throw new Error('รูปแบบ Recovery Key ไม่ถูกต้อง');
  return raw;
}

export function isEncryptedReport(value: unknown): value is EncryptedReport {
  if (!value || typeof value !== 'object') return false;
  const record = value as Record<string, unknown>;
  return record.version === 2 &&
    ['ciphertext', 'iv', 'passphraseSalt', 'passphraseWrappedKey', 'passphraseIv', 'recoveryWrappedKey', 'recoveryIv', 'updatedAt']
      .every(field => typeof record[field] === 'string');
}

export function isLegacyReport(value: unknown): value is Report {
  if (!value || typeof value !== 'object') return false;
  const report = value as Partial<Report>;
  return Boolean(report.profile && typeof report.profile === 'object' && Array.isArray(report.works));
}

function validateReport(value: unknown): Report {
  if (!value || typeof value !== 'object') throw new Error('ข้อมูลเอกสารไม่ถูกต้อง');
  const report = value as Report;
  if (!report.profile || !Array.isArray(report.works) || !Array.isArray(report.outstandingReports)) {
    throw new Error('ข้อมูลเอกสารไม่ถูกต้อง');
  }
  return report;
}

export async function encryptReport(report: Report, vault: VaultKey, uid: string): Promise<EncryptedReport> {
  const iv = randomBytes(12);
  const ciphertext = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv, additionalData: aad(uid, 'report') }, vault.key, encoder.encode(JSON.stringify(report)),
  );
  return { ...vault.metadata, ciphertext: base64(bytes(ciphertext)), iv: base64(iv), updatedAt: new Date().toISOString() };
}

async function decryptReport(record: EncryptedReport, key: CryptoKey, uid: string): Promise<Report> {
  const plaintext = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: unbase64(record.iv) as BufferSource, additionalData: aad(uid, 'report') },
    key, unbase64(record.ciphertext) as BufferSource,
  );
  return validateReport(JSON.parse(decoder.decode(plaintext)));
}

export async function createVault(report: Report, passphrase: string, uid: string) {
  const rawKey = randomBytes(32);
  const salt = randomBytes(16);
  const recovery = randomBytes(32);
  const passphraseWrapped = await wrap(rawKey, await passphraseKey(passphrase, salt), uid, 'passphrase');
  const recoveryWrapped = await wrap(rawKey, await importAes(recovery), uid, 'recovery');
  const vault: VaultKey = {
    key: await importAes(rawKey),
    metadata: {
      version: 2,
      passphraseSalt: base64(salt),
      passphraseWrappedKey: passphraseWrapped.wrapped,
      passphraseIv: passphraseWrapped.iv,
      recoveryWrappedKey: recoveryWrapped.wrapped,
      recoveryIv: recoveryWrapped.iv,
    },
  };
  return { vault, record: await encryptReport(report, vault, uid), recoveryKey: recoveryString(recovery) };
}

export async function unlockVault(record: EncryptedReport, passphrase: string, uid: string) {
  const wrappingKey = await passphraseKey(passphrase, unbase64(record.passphraseSalt));
  const rawKey = await unwrap(record.passphraseWrappedKey, record.passphraseIv, wrappingKey, uid, 'passphrase');
  const vault: VaultKey = {
    key: await importAes(rawKey),
    metadata: {
      version: 2,
      passphraseSalt: record.passphraseSalt,
      passphraseWrappedKey: record.passphraseWrappedKey,
      passphraseIv: record.passphraseIv,
      recoveryWrappedKey: record.recoveryWrappedKey,
      recoveryIv: record.recoveryIv,
    },
  };
  return { vault, report: await decryptReport(record, vault.key, uid) };
}

export async function recoverVault(record: EncryptedReport, recoveryKey: string, newPassphrase: string, uid: string) {
  const rawKey = await unwrap(record.recoveryWrappedKey, record.recoveryIv, await importAes(parseRecovery(recoveryKey)), uid, 'recovery');
  const key = await importAes(rawKey);
  const report = await decryptReport(record, key, uid);
  const salt = randomBytes(16);
  const nextRecovery = randomBytes(32);
  const passphraseWrapped = await wrap(rawKey, await passphraseKey(newPassphrase, salt), uid, 'passphrase');
  const recoveryWrapped = await wrap(rawKey, await importAes(nextRecovery), uid, 'recovery');
  const vault: VaultKey = {
    key,
    metadata: {
      version: 2,
      passphraseSalt: base64(salt),
      passphraseWrappedKey: passphraseWrapped.wrapped,
      passphraseIv: passphraseWrapped.iv,
      recoveryWrappedKey: recoveryWrapped.wrapped,
      recoveryIv: recoveryWrapped.iv,
    },
  };
  return { vault, report, record: await encryptReport(report, vault, uid), recoveryKey: recoveryString(nextRecovery) };
}
