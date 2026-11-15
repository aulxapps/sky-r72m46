# Skyverse iOS (Capacitor)

Bundle ID: `com.skyverse.app`  
Display name: Skyverse  
This folder was generated with Capacitor 8 on Linux. It cannot be compiled or signed here — open `App/App.xcodeproj` in Xcode on a Mac.

## Before a store or TestFlight build

1. From `frontend/`: `yarn build && npx cap sync ios`
2. Replace the AdMob **test** application ID in `App/App/Info.plist` (`ca-app-pub-3940256099942544~1458002511`) with the real Skyverse iOS app ID, and replace the test interstitial unit in `src/native/ads.ts`.
3. Add Google’s full SKAdNetwork list to `Info.plist`.
4. Add app icons and a custom splash (`@capacitor/assets` or in Assets.xcassets).
5. In Xcode, choose the PRABHDEEP AULAKH team, set signing, and test on a real iPhone.
6. Do not start a GitHub Actions / EAS / TestFlight upload without a separate approval.

ATT usage string and UMP consent are already wired. The interstitial is requested at most once per session, 900 ms after the results card, never at launch.
