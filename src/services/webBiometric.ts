type StoredPlatformCredential = {
  id: string;
  publicKey: string;
  algorithm: number;
};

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

function readCredential(userId: string): StoredPlatformCredential | null {
  try {
    const stored = localStorage.getItem(credentialKey(userId));
    if (!stored) return null;
    const value = JSON.parse(stored) as Partial<StoredPlatformCredential>;
    if (typeof value.id !== 'string' || typeof value.publicKey !== 'string' || value.algorithm !== -7) return null;
    return value as StoredPlatformCredential;
  } catch { return null; }
}

function requireWebAuthn(): void {
  if (!window.isSecureContext || !navigator.credentials || !window.PublicKeyCredential || !crypto?.subtle) {
    throw new Error('platform-authenticator-unsupported');
  }
}

function derEcdsaToRaw(signature: ArrayBuffer): ArrayBuffer {
  const der = new Uint8Array(signature);
  if (der[0] !== 0x30) throw new Error('invalid-authenticator-signature');
  let offset = 2;
  if (der[1] & 0x80) offset += (der[1] & 0x7f);
  if (der[offset++] !== 0x02) throw new Error('invalid-authenticator-signature');
  const rLength = der[offset++];
  const r = der.slice(offset, offset + rLength);
  offset += rLength;
  if (der[offset++] !== 0x02) throw new Error('invalid-authenticator-signature');
  const sLength = der[offset++];
  const s = der.slice(offset, offset + sLength);
  const raw = new Uint8Array(64);
  raw.set(r.slice(Math.max(0, r.length - 32)), 32 - Math.min(32, r.length));
  raw.set(s.slice(Math.max(0, s.length - 32)), 64 - Math.min(32, s.length));
  return raw.buffer;
}

export function hasWebBiometricCredential(userId: string): boolean {
  return Boolean(readCredential(userId));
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
      pubKeyCredParams: [{ type: 'public-key', alg: -7 }],
      authenticatorSelection: {
        authenticatorAttachment: 'platform',
        residentKey: 'preferred',
        userVerification: 'required',
      },
      timeout: 60_000,
      attestation: 'none',
    },
  });
  if (!(credential instanceof PublicKeyCredential) || !(credential.response instanceof AuthenticatorAttestationResponse)) {
    throw new Error('platform-authenticator-cancelled');
  }
  const response = credential.response;
  const publicKey = response.getPublicKey();
  const algorithm = response.getPublicKeyAlgorithm();
  if (!publicKey || algorithm !== -7) throw new Error('platform-authenticator-key-unsupported');

  // Verify that this credential can sign a fresh challenge before enabling the lock.
  const record: StoredPlatformCredential = {
    id: encodeBase64Url(new Uint8Array(credential.rawId)),
    publicKey: encodeBase64Url(new Uint8Array(publicKey)),
    algorithm,
  };
  try { localStorage.setItem(credentialKey(userId), JSON.stringify(record)); }
  catch { throw new Error('platform-authenticator-storage-unavailable'); }
  try {
    await authenticateWebBiometric(userId);
  } catch (error) {
    localStorage.removeItem(credentialKey(userId));
    throw error;
  }
}

export async function authenticateWebBiometric(userId: string): Promise<void> {
  requireWebAuthn();
  const stored = readCredential(userId);
  if (!stored) throw new Error('platform-authenticator-not-enrolled');

  const challenge = crypto.getRandomValues(new Uint8Array(32));
  const credential = await navigator.credentials.get({
    publicKey: {
      challenge,
      rpId: window.location.hostname,
      allowCredentials: [{ type: 'public-key', id: decodeBase64Url(stored.id) }],
      userVerification: 'required',
      timeout: 60_000,
    },
  });
  if (!(credential instanceof PublicKeyCredential) || !(credential.response instanceof AuthenticatorAssertionResponse)) {
    throw new Error('platform-authenticator-failed');
  }

  const response = credential.response;
  if (encodeBase64Url(new Uint8Array(credential.rawId)) !== stored.id) throw new Error('platform-authenticator-id-mismatch');
  const clientData = JSON.parse(new TextDecoder().decode(response.clientDataJSON)) as { type?: string; challenge?: string; origin?: string };
  if (clientData.type !== 'webauthn.get' || clientData.challenge !== encodeBase64Url(challenge) || clientData.origin !== window.location.origin) {
    throw new Error('platform-authenticator-client-data-invalid');
  }
  const authData = new Uint8Array(response.authenticatorData);
  const expectedRpHash = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(window.location.hostname)));
  if (authData.length < 37 || authData.slice(0, 32).some((byte, index) => byte !== expectedRpHash[index])) {
    throw new Error('platform-authenticator-rp-id-mismatch');
  }
  const flags = authData[32];
  if ((flags & 0x01) === 0 || (flags & 0x04) === 0) throw new Error('platform-authenticator-user-verification-required');

  const clientDataHash = new Uint8Array(await crypto.subtle.digest('SHA-256', response.clientDataJSON));
  const signedData = new Uint8Array(authData.length + clientDataHash.length);
  signedData.set(authData);
  signedData.set(clientDataHash, authData.length);
  const publicKey = await crypto.subtle.importKey(
    'spki', decodeBase64Url(stored.publicKey), { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify'],
  );
  const valid = await crypto.subtle.verify(
    { name: 'ECDSA', hash: 'SHA-256' }, publicKey, derEcdsaToRaw(response.signature), signedData,
  );
  if (!valid) throw new Error('platform-authenticator-signature-invalid');
}

export function removeWebBiometric(userId: string): void {
  try { localStorage.removeItem(credentialKey(userId)); } catch {}
}
