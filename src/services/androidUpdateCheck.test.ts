import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CURRENT_ANDROID_VERSION_CODE, isNewerAndroidRelease } from './androidUpdateCheck.ts';

test('Android update checker accepts only a higher integer version code', () => {
  assert.equal(isNewerAndroidRelease(CURRENT_ANDROID_VERSION_CODE), false);
  assert.equal(isNewerAndroidRelease(CURRENT_ANDROID_VERSION_CODE - 1), false);
  assert.equal(isNewerAndroidRelease(CURRENT_ANDROID_VERSION_CODE + 1), true);
  assert.equal(isNewerAndroidRelease(Number.NaN), false);
});

test('published update manifest matches the APK being built', () => {
  const manifest = JSON.parse(readFileSync(new URL('../../public/app-update.json', import.meta.url), 'utf8')) as {
    versionCode: number;
    versionName: string;
    downloadUrl: string;
  };
  const androidBuild = readFileSync(new URL('../../android/app/build.gradle', import.meta.url), 'utf8');
  const buildCode = Number(/versionCode\s+(\d+)/.exec(androidBuild)?.[1]);
  const buildName = /versionName\s+"([^"]+)"/.exec(androidBuild)?.[1];
  assert.equal(manifest.versionCode, CURRENT_ANDROID_VERSION_CODE);
  assert.equal(manifest.versionCode, buildCode);
  assert.equal(manifest.versionName, buildName);
  assert.ok(manifest.downloadUrl.startsWith('https://'));
});
