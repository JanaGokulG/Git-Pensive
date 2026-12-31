import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

let cachedKey: Buffer | null = null;

function resolveSecretKey(customSecret?: string): Buffer {
  if (customSecret) {
    return crypto.createHash('sha256').update(customSecret).digest();
  }
  if (cachedKey) return cachedKey;

  const envSecret = process.env.APP_SECRET_KEY?.trim();
  if (envSecret) {
    cachedKey = crypto.createHash('sha256').update(envSecret).digest();
    return cachedKey;
  }

  const dataDir = process.env.DATA_DIR || path.resolve(process.cwd(), 'data');
  const secretPath = path.join(dataDir, '.secret');

  try {
    if (!fs.existsSync(dataDir)) {
      fs.mkdirSync(dataDir, { recursive: true });
    }
    if (fs.existsSync(secretPath)) {
      const existing = fs.readFileSync(secretPath, 'utf8').trim();
      cachedKey = crypto.createHash('sha256').update(existing).digest();
      return cachedKey;
    }
    const generated = crypto.randomBytes(32).toString('hex');
    fs.writeFileSync(secretPath, generated, { mode: 0o600 });
    cachedKey = crypto.createHash('sha256').update(generated).digest();
    return cachedKey;
  } catch {
    // Fallback ephemeral key if filesystem is read-only
    cachedKey = crypto.createHash('sha256').update('git-pensive-fallback-local-key').digest();
    return cachedKey;
  }
}

export function encryptText(plainText: string, customSecret?: string): string {
  const key = resolveSecretKey(customSecret);
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const encrypted = Buffer.concat([cipher.update(plainText, 'utf8'), cipher.final()]);
  const authTag = cipher.getAuthTag();
  return `${iv.toString('hex')}:${authTag.toString('hex')}:${encrypted.toString('hex')}`;
}

export function decryptText(payload: string, customSecret?: string): string {
  const parts = payload.split(':');
  if (parts.length !== 3) {
    throw new Error('Malformed encrypted payload');
  }
  const [ivHex, tagHex, dataHex] = parts;
  const key = resolveSecretKey(customSecret);
  const decipher = crypto.createDecipheriv('aes-256-gcm', key, Buffer.from(ivHex, 'hex'));
  decipher.setAuthTag(Buffer.from(tagHex, 'hex'));
  const decrypted = Buffer.concat([
    decipher.update(Buffer.from(dataHex, 'hex')),
    decipher.final(),
  ]);
  return decrypted.toString('utf8');
}

