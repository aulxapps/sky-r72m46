# SKYVERSE — Technical & Release Report (v1)

## 1. Working (implemented and tested)
- Home screen (logo, PLAY NOW, Select Aircraft, Select Location, Challenges, My Scores, Settings, About/Privacy/Support)
- One playable aircraft (SkyLiner 320, fictional low-poly passenger jet) with animated gear, flaps, elevator, rudder, spinning fans, nav/strobe/beacon lights
- One environment: "Harbour Bay" — fictional, Sydney-inspired (coast, harbour, sail-roof hall, arch bridge, CBD towers, suburbs, trees, hills) with one runway (34/16) and runway/approach lights
- Arcade physics: thrust/drag, rotation, liftoff, banked turns, climb/descent, stall, braking, ground steering; beginner auto-level assist; landing assist (aligns, glide path, speed)
- Touch controls: joystick (climb/dive + left/right), speed slider, Engine, Takeoff, Gear, Flaps, Brake, Wipers, Camera, Hide HUD, Pause (Resume/Restart/End flight/Sound/Quit); keyboard on desktop
- Cameras: Cockpit (swipe 360° look, pinch zoom, double-tap reset), Chase, Left wing, Right wing, Free orbit — smooth transitions without resetting the flight
- Cockpit: seats, windscreen frame, live instrument panel (speed, altitude, heading, V/S, fuel, throttle, gear/flaps/brake lamps, warnings), moving throttle & yoke, master warning/caution lights, animated wipers clearing raindrops
- Weather: Sunny, Cloudy, Rainy (with lightning & thunder), Foggy, Sunset, Night (city/runway lights, stars)
- 5 checkpoint rings, collision with ground/water/towers, crash → restart
- Scoring /100 (Takeoff 20, Flight control 20, Checkpoints 20, Landing 30, Safe stopping 10), Bronze/Silver/Gold, personal best, pilot levels (XP), flight history, 6 offline challenges, share score text
- Synthesized original audio (no files): engine start/spool, engine tone follows throttle, wind, rain, tyres, brakes, clicks, gear, flaps, wipers, thunder, success, crash, warning beeps; master volume + sound on/off
- Settings: graphics Low/Medium/High, assists, control & camera sensitivity, units, left-handed layout
- Progress saved locally (localStorage); no accounts, no servers, no ads, no IAP

## 2. Partial / deferred to later versions
- Extra aircraft (Sparrow T1 trainer, Swift X private jet) and 5 more locations are shown as locked "coming soon"
- Daily challenges (only fixed offline challenges in v1); device-tilt control; gamepad
- Web fonts load from Google Fonts — bundle them locally before store release for full offline use

## 3. Placeholder assets
- Home hero image is AI-generated original art (/public/assets/hero.jpg). All 3D models are procedural primitives. Support e-mail `support@skyverse.app` is a placeholder.

## 4. Geographic data
- None used. All environments are fictional and labelled as "inspired by".

## 5–7. API keys, licences, operating costs
- No API keys. No third-party paid services. Libraries: React (MIT), three.js (MIT), @react-three/fiber (MIT), lucide-react (ISC). Operating cost: $0 (static app).

## 8. iOS & Android publishing steps (Capacitor)
1. `yarn add @capacitor/core @capacitor/cli @capacitor/ios @capacitor/android` and `npx cap init SKYVERSE app.skyverse.game --web-dir=build`
2. `yarn build` then `npx cap add ios` / `npx cap add android`, then `npx cap sync`
3. Lock gameplay to landscape (Xcode: Device Orientation; Android: `android:screenOrientation="sensorLandscape"`), add app icons/splash (`@capacitor/assets`)
4. iOS: Apple Developer account ($99/yr), open `ios/App` in Xcode, set signing team, test on a real iPhone, archive → App Store Connect, fill privacy "Data Not Collected", submit
5. Android: Google Play Console ($25 once), open `android/` in Android Studio, build signed AAB, test on a real device, upload, complete Data safety form ("no data collected")
6. Not App-Store-ready until tested on real devices (performance, audio unlock, safe areas).
