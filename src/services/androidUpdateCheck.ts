import { Capacitor, CapacitorHttp } from '@capacitor/core';

export interface AndroidReleaseInfo {
  versionCode: number;
  versionName: string;
  downloadUrl: string;
  releaseNotesSi?: string;
  releaseNotesEn?: string;
}

// Keep this in sync with android/app/build.gradle's versionCode.
export const CURRENT_ANDROID_VERSION_CODE = 12;

export function isNewerAndroidRelease(versionCode: number): boolean {
  return Number.isInteger(versionCode) && versionCode > CURRENT_ANDROID_VERSION_CODE;
}

export async function checkForAndroidRelease(): Promise<AndroidReleaseInfo | null> {
  if (Capacitor.getPlatform() !== 'android') return null;
  const manifestUrl = `https://hmwallet-01.web.app/app-update.json?check=${Date.now()}`;
  const response = await CapacitorHttp.get({
    url: manifestUrl,
    headers: { 'Cache-Control': 'no-cache' },
    responseType: 'json',
  });
  if (response.status < 200 || response.status >= 300) throw new Error(`Update check failed (${response.status}).`);
  const release = response.data as Partial<AndroidReleaseInfo>;
  if (typeof release.versionCode !== 'number' || !Number.isInteger(release.versionCode) || !release.versionName || !release.downloadUrl) {
    throw new Error('The update information is incomplete.');
  }
  const url = new URL(release.downloadUrl);
  if (url.protocol !== 'https:' || !['drive.google.com', 'hmwallet-01.web.app', 'github.com', 'raw.githubusercontent.com'].includes(url.hostname)) {
    throw new Error('The update download address is not trusted.');
  }
  if (!isNewerAndroidRelease(release.versionCode)) return null;
  return release as AndroidReleaseInfo;
}
