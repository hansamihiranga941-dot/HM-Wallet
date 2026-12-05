import { readFile, writeFile } from 'node:fs/promises';

const file = new URL('../node_modules/@capgo/capacitor-native-biometric/android/src/main/java/ee/forgr/biometric/AuthActivity.java', import.meta.url);
const source = await readFile(file, 'utf8');
const strongFace = 'case 4: // FACE_AUTHENTICATION\n                    authenticators |= BiometricManager.Authenticators.BIOMETRIC_STRONG;';
const weakFace = 'case 4: // FACE_AUTHENTICATION\n                    // Many Android face unlock implementations are classified as weak.\n                    // Permit the OS-reported face modality alongside strong biometrics.\n                    authenticators |= BiometricManager.Authenticators.BIOMETRIC_WEAK;';

if (source.includes(weakFace)) process.exit(0);
if (!source.includes(strongFace)) {
  throw new Error('Android biometric plugin changed; review its FACE_AUTHENTICATION mapping before rebuilding.');
}
await writeFile(file, source.replace(strongFace, weakFace));
console.log('Enabled OS-approved weak Android face authentication for HM Wallet biometric unlock.');
