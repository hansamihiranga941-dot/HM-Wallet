const credentialKey = (userId: string) => `hmwallet.webBiometric.${userId}`;

function encodeBase64Url(bytes: Uint8Array): string {
  let binary = '';
  bytes.forEach((value) => { binary += String.fromCharCode(value); });
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function decodeBase64Url(value: string): ArrayBuffer {
  const base64 = value.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (value.length % 4)) % 4);
  const binary = atob(base64);
  return Uint8Array.from(binary, (character) => character.charCodeAt(0)).buffer as ArrayBuffer;
}

function requireWebAuthn(): void {
  if (!window.isSecureContext || !navigator.credentials || !window.PublicKeyCredential) {
    throw new Error('platform-authenticator-unsupported');
  }
}

export function hasWebBiometricCredential(userId: string): boolean {
  try { return Boolean(localStorage.getItem(credentialKey(userId))); } catch { return false; }
}

export async function registerWebBiometric(userId: string, email: string): Promise<void> {
  requireWebAuthn();
  const available = await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable();
  if (!available) throw new Error('platform-authenticator-unavailable');

  const challenge = crypto.getRandomValues(new Uint8Array(32));
  const userIdHash = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(userId)));
  const credential = await navigator.credentials.create({
    publicKey: {
      challenge,
      rp: { name: 'HM Wallet', id: window.location.hostname },
      user: { id: userIdHash, name: email, displayName: email },
      pubKeyCredParams: [{ type: 'public-key', alg: -7 }, { type: 'public-key', alg: -257 }],
      authenticatorSelection: {
        authenticatorAttachment: 'platform',
        residentKey: 'preferred',
        userVerification: 'required',
      },
      timeout: 60_000,
      attestation: 'none',
    },
  });
  if (!(credential instanceof PublicKeyCredential)) throw new Error('platform-authenticator-cancelled');
  localStorage.setItem(credentialKey(userId), encodeBase64Url(new Uint8Array(credential.rawId)));
}

export async function authenticateWebBiometric(userId: string): Promise<void> {
  requireWebAuthn();
  const storedCredential = localStorage.getItem(credentialKey(userId));
  if (!storedCredential) throw new Error('platform-authenticator-not-enrolled');

  const credential = await navigator.credentials.get({
    publicKey: {
      challenge: crypto.getRandomValues(new Uint8Array(32)),
      rpId: window.location.hostname,
      allowCredentials: [{ type: 'public-key', id: decodeBase64Url(storedCredential) }],
      userVerification: 'required',
      timeout: 60_000,
    },
  });
  if (!(credential instanceof PublicKeyCredential) || !(credential.response instanceof AuthenticatorAssertionResponse)) {
    throw new Error('platform-authenticator-failed');
  }
}

export function removeWebBiometric(userId: string): void {
  try { localStorage.removeItem(credentialKey(userId)); } catch {}
}
