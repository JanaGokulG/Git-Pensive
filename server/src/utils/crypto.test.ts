import { describe, expect, it } from 'vitest';
import { decryptText, encryptText } from './crypto.js';

describe('crypto utils', () => {
  it('encrypts and decrypts a GitHub PAT with AES-256-GCM', () => {
    const secret = 'test-local-secret-key';
    const token = 'ghp_exampleToken1234567890abcdef';
    const encrypted = encryptText(token, secret);

    expect(encrypted).not.toContain(token);
    expect(encrypted.split(':')).toHaveLength(3);
    expect(decryptText(encrypted, secret)).toBe(token);
  });
});

