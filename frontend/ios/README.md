# Skyverse iOS (Capacitor)

Bundle ID: `com.skyverse.app`  
Display name: Skyverse  
Version: 1.0.0 (build 1)  
Team: J9D6X4NNFA

This folder was generated with Capacitor 8. Compile, sign and upload from Xcode on a Mac, or use the `iOS build to TestFlight` GitHub Actions workflow (workflow_dispatch only — do not start it until the App Store Connect app record exists).

## Ads

- Debug / local (`yarn build` without flags, Xcode Debug): Google test app ID and test interstitial.
- Release / TestFlight (workflow sets `REACT_APP_ADMOB_USE_PROD=true`, Xcode Release uses `release.xcconfig`): production app ID `ca-app-pub-7744663417583190~8312853178` and interstitial `ca-app-pub-7744663417583190/1836054672`.

Never click live ads on a developer device. Local work stays on test IDs.

## Local release build

```bash
cd frontend
REACT_APP_ADMOB_USE_PROD=true yarn build
npx cap sync ios
# then archive in Xcode, or: cd ios && ASC_AUTH_KEY_PATH=... fastlane testflight_internal
```

## Signing (CI)

Release archives use manual signing with an iOS Distribution certificate and
the "Skyverse App Store" provisioning profile. GitHub Actions reads the
certificate from the `IOS_DIST_CERT_P12` / `IOS_DIST_CERT_PASSWORD` secrets
and the App Store Connect API key from the existing `EXPO_ASC_*` secrets.
This does not replace the CarVee or Remry Expo certificates. Debug builds
keep automatic signing with a development identity.
