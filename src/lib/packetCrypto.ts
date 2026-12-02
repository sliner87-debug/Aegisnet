// Real Web Crypto API (AES-256-GCM) packet encryption engine

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export interface CryptoEngineState {
  key: CryptoKey;
  keyFingerprint: string;
  createdAt: string;
}

export async function createAes256Key(): Promise<CryptoEngineState> {
  const key = await crypto.subtle.generateKey(
    { name: 'AES-GCM', length: 256 },
    true,
    ['encrypt', 'decrypt']
  );

  const rawKey = new Uint8Array(await crypto.subtle.exportKey('raw', key));
  const hashBuffer = await crypto.subtle.digest('SHA-256', rawKey);
  const hashHex = bytesToHex(new Uint8Array(hashBuffer));
  const fingerprint = hashHex
    .slice(0, 16)
    .toUpperCase()
    .replace(/(.{4})/g, '$1-')
    .slice(0, -1);

  return {
    key,
    keyFingerprint: fingerprint,
    createdAt: new Date().toISOString(),
  };
}

export async function encryptPacketPayload(
  key: CryptoKey,
  plaintext: string
): Promise<{
  ivHex: string;
  ciphertextPreview: string;
  originalSizeBytes: number;
  encryptionTimeMs: number;
}> {
  const start = performance.now();
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const encoded = new TextEncoder().encode(plaintext);

  const encryptedBuffer = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    key,
    encoded
  );

  const elapsed = Math.max(0.2, Number((performance.now() - start).toFixed(2)));
  const cipherBytes = new Uint8Array(encryptedBuffer);
  const hex = bytesToHex(cipherBytes);

  return {
    ivHex: bytesToHex(iv),
    ciphertextPreview: `${hex.slice(0, 24)}…${hex.slice(-12)}`,
    originalSizeBytes: encoded.byteLength,
    encryptionTimeMs: elapsed,
  };
}

export async function sha256Hex(input: string): Promise<string> {
  const encoded = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest('SHA-256', encoded);
  return bytesToHex(new Uint8Array(digest));
}
