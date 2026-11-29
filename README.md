# HM Wallet

HM Wallet is a Sinhala and English personal income and expense tracker built with React, Firebase, and Capacitor for web and Android.

## Run locally

Requirements: Node.js 22 or later.

```sh
npm ci
npm run dev
```

## Build the website

```sh
npm run lint
npm run build
```

The production website files are created in `dist/`.

## Build the Android app

Install the Android SDK and Java 17, then run:

```sh
npm ci
npm run build
npx cap sync android
```

On Windows, build the debug APK from the `android` directory with `gradlew.bat assembleDebug`. The APK is written to `android/app/build/outputs/apk/debug/`.

## Firebase

The Firebase web app configuration is in `firebase-applet-config.json`. Firestore access rules are in `firestore.rules`. Sign in to the correct Firebase project with Firebase CLI before deploying hosting or rules.

## Tests

```sh
npm run lint
node --experimental-strip-types --test src/utils/*.test.ts src/services/*.test.ts
```

Never commit `.env.local`, API keys for external services, signing keys, or local Android SDK settings.
