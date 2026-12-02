import { sha256Hex } from './packetCrypto';

const CREDENTIAL_STORAGE_KEY = 'aegisnet_webauthn_cred_id';
const PASSCODE_HASH_KEY = 'aegisnet_vault_pin_hash';

function bufferToBase64Url(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function base64UrlToBuffer(base64Url: string): Uint8Array {
  const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
  const padded = base64 + '='.repeat((4 - (base64.length % 4)) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export interface BiometricCapability {
  webAuthnSupported: boolean;
  platformAuthenticatorAvailable: boolean;
  hasEnrolledBiometric: boolean;
  hasPasscodeSet: boolean;
  inSandboxedFrame: boolean;
}

export async function checkBiometricCapability(): Promise<BiometricCapability> {
  const webAuthnSupported =
    typeof window !== 'undefined' &&
    typeof window.PublicKeyCredential !== 'undefined' &&
    typeof navigator.credentials !== 'undefined';

  let platformAuthenticatorAvailable = false;
  if (webAuthnSupported && typeof PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable === 'function') {
    try {
      platformAuthenticatorAvailable =
        await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable();
    } catch {
      platformAuthenticatorAvailable = false;
    }
  }

  let inSandboxedFrame = false;
  try {
    inSandboxedFrame = window.self !== window.top;
  } catch {
    inSandboxedFrame = true;
  }

  const hasEnrolledBiometric = Boolean(localStorage.getItem(CREDENTIAL_STORAGE_KEY));
  const hasPasscodeSet = Boolean(localStorage.getItem(PASSCODE_HASH_KEY));

  return {
    webAuthnSupported,
    platformAuthenticatorAvailable,
    hasEnrolledBiometric,
    hasPasscodeSet,
    inSandboxedFrame,
  };
}

export async function enrollBiometricPasskey(userLabel = 'AegisNet Device Owner'): Promise<{
  ok: boolean;
  credentialId?: string;
  error?: string;
}> {
  if (typeof window === 'undefined' || !window.PublicKeyCredential) {
    return { ok: false, error: 'WebAuthn biometrics are unavailable in this browser.' };
  }

  try {
    const challenge = crypto.getRandomValues(new Uint8Array(32));
    const userId = crypto.getRandomValues(new Uint8Array(16));

    const credential = (await navigator.credentials.create({
      publicKey: {
        challenge,
        rp: {
          name: 'AegisNet Security Vault',
          id: window.location.hostname,
        },
        user: {
          id: userId,
          name: userLabel,
          displayName: userLabel,
        },
        pubKeyCredParams: [
          { alg: -7, type: 'public-key' },
          { alg: -257, type: 'public-key' },
        ],
        authenticatorSelection: {
          authenticatorAttachment: 'platform',
          userVerification: 'required',
        },
        timeout: 60000,
        attestation: 'none',
      },
    })) as PublicKeyCredential | null;

    if (!credential) {
      return { ok: false, error: 'Biometric enrollment was cancelled.' };
    }

    const credId = bufferToBase64Url(credential.rawId);
    localStorage.setItem(CREDENTIAL_STORAGE_KEY, credId);
    return { ok: true, credentialId: credId };
  } catch (err: unknown) {
    const msg =
      err instanceof Error
        ? err.message
        : 'Platform biometric prompt could not be completed in this environment.';
    return { ok: false, error: msg };
  }
}

export async function verifyBiometricPasskey(): Promise<{
  ok: boolean;
  error?: string;
}> {
  const storedId = localStorage.getItem(CREDENTIAL_STORAGE_KEY);
  if (!storedId) {
    return { ok: false, error: 'No biometric credential enrolled on this device yet.' };
  }

  try {
    const challenge = crypto.getRandomValues(new Uint8Array(32));
    const rawId = base64UrlToBuffer(storedId);

    const assertion = await navigator.credentials.get({
      publicKey: {
        challenge,
        rpId: window.location.hostname,
        allowCredentials: [
          {
            id: rawId.buffer as ArrayBuffer,
            type: 'public-key',
          },
        ],
        userVerification: 'required',
        timeout: 60000,
      },
    });

    if (!assertion) {
      return { ok: false, error: 'Biometric verification was cancelled.' };
    }
    return { ok: true };
  } catch (err: unknown) {
    const msg =
      err instanceof Error ? err.message : 'Biometric authentication could not be verified.';
    return { ok: false, error: msg };
  }
}

export async function setVaultPasscode(pin: string): Promise<void> {
  const hash = await sha256Hex(`aegisnet-vault-v1:${pin.trim()}`);
  localStorage.setItem(PASSCODE_HASH_KEY, hash);
}

export async function verifyVaultPasscode(pin: string): Promise<boolean> {
  const stored = localStorage.getItem(PASSCODE_HASH_KEY);
  const candidate = await sha256Hex(`aegisnet-vault-v1:${pin.trim()}`);
  if (!stored) {
    // Allow setting a 6-digit PIN on first use or default recovery code 246810
    const defaultHash = await sha256Hex('aegisnet-vault-v1:246810');
    return candidate === defaultHash;
  }
  return stored === candidate;
}

export function clearBiometricEnrollment(): void {
  localStorage.removeItem(CREDENTIAL_STORAGE_KEY);
}
