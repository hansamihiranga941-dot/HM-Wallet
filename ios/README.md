# HM Wallet for iOS

The Capacitor iOS project is in `ios/App`. It uses the same HM Wallet web app and Firebase backend as the website and Android app.

## Build on a Mac

1. Install Xcode and Node.js on a Mac.
2. Clone this repository and run `npm ci`.
3. Run `npm run build` and `npx cap sync ios`.
4. Open `ios/App/App.xcodeproj` in Xcode.
5. In **Signing & Capabilities**, select your Apple developer team and confirm the bundle identifier `com.hansamihiranga.moneymanager` is registered for that team.
6. Connect an iPhone to install a development build, or use **Product → Archive** to prepare a release.

## Sharing with other iPhone users

An iOS project in GitHub is source code; it is not an installable iPhone download. To distribute to testers through TestFlight or publish on the App Store, the app must be signed and submitted using an Apple Developer Program account and App Store Connect. Apple must approve the App Store listing before general public release.

Do not commit signing certificates, provisioning profiles, Apple API keys, or passwords to this repository.
