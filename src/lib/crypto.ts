import crypto from "node:crypto";

const SCRYPT_KEYLEN = 32;
const SCRYPT_COST = 16384;

export function generateSaltHex(bytes = 16): string {
  return crypto.randomBytes(bytes).toString("hex");
}

export function deriveVaultKey(passphrase: string, saltHex: string): Buffer {
  return crypto.scryptSync(passphrase, Buffer.from(saltHex, "hex"), SCRYPT_KEYLEN, {
    N: SCRYPT_COST,
    r: 8,
    p: 1,
  });
}

export function createPassphraseVerifier(key: Buffer, saltHex: string): string {
  return crypto.createHmac("sha256", key).update(`aki-vault-verifier:${saltHex}`).digest("hex");
}

export function verifyPassphraseVerifier(key: Buffer, saltHex: string, expectedHex: string): boolean {
  const actual = createPassphraseVerifier(key, saltHex);
  const a = Buffer.from(actual, "hex");
  const b = Buffer.from(expectedHex, "hex");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export function encryptSecret(plaintext: string, key: Buffer): {
  ciphertext: string;
  iv: string;
  authTag: string;
} {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
  const encrypted = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);
  const authTag = cipher.getAuthTag();
  return {
    ciphertext: encrypted.toString("base64"),
    iv: iv.toString("base64"),
    authTag: authTag.toString("base64"),
  };
}

export function decryptSecret(
  ciphertextB64: string,
  ivB64: string,
  authTagB64: string,
  key: Buffer
): string {
  const decipher = crypto.createDecipheriv(
    "aes-256-gcm",
    key,
    Buffer.from(ivB64, "base64")
  );
  decipher.setAuthTag(Buffer.from(authTagB64, "base64"));
  const decrypted = Buffer.concat([
    decipher.update(Buffer.from(ciphertextB64, "base64")),
    decipher.final(),
  ]);
  return decrypted.toString("utf8");
}

// API Key generation & salted SHA-256 verification (never stored plaintext)
export function generateApiKeyToken(): { rawKey: string; prefix: string; saltHex: string; hashHex: string } {
  const rawSecret = crypto.randomBytes(24).toString("hex");
  const rawKey = `aki_live_${rawSecret}`;
  const prefix = rawKey.slice(0, 15);
  const saltHex = crypto.randomBytes(16).toString("hex");
  const hashHex = hashApiKey(rawKey, saltHex);
  return { rawKey, prefix, saltHex, hashHex };
}

export function hashApiKey(rawKey: string, saltHex: string): string {
  return crypto.createHash("sha256").update(`${saltHex}:${rawKey}`).digest("hex");
}

export function verifyApiKeyHash(rawKey: string, saltHex: string, expectedHashHex: string): boolean {
  const actual = Buffer.from(hashApiKey(rawKey, saltHex), "hex");
  const expected = Buffer.from(expectedHashHex, "hex");
  if (actual.length !== expected.length) return false;
  return crypto.timingSafeEqual(actual, expected);
}
