# SKYVERSE independence and iOS path

Prepared 16 November 2026 (Australia/Adelaide) from the Emergent export of “Skyverse Cockpit”. This document describes what the code actually does, what is still tied to Emergent, and how to ship a free iOS app that we fully own.

## 1. What the app does

SKYVERSE is a lightweight 3D arcade flying game, not a professional or certified flight simulator. All aircraft and places are fictional.

v1, as implemented in this repo:

- Home screen with logo, PLAY NOW, Select aircraft, Select location, Challenges, My scores, Settings, and About / Privacy / Support.
- One playable aircraft: SkyLiner 320, a low-poly passenger jet with animated gear, flaps, elevator, rudder, fans and lights.
- One environment: Harbour Bay (Sydney-inspired, not geographically accurate), with one runway (34/16), coast, harbour, bridge, city and hills.
- Arcade physics: thrust, drag, rotation, liftoff, banked turns, climb, stall, braking, ground steering, beginner auto-level, and landing assist.
- Touch controls (joystick, speed slider, Engine, Takeoff, Gear, Flaps, Brake, Wipers, Camera, Hide HUD, Pause) and a desktop keyboard.
- Cameras: cockpit (swipe to look, pinch zoom), chase, left/right wing, free orbit.
- Live cockpit instruments and weather: Sunny, Cloudy, Rainy (lightning and thunder), Foggy, Sunset, Night.
- Five checkpoint rings, ground/water/tower collisions, crash and restart.
- Scoring out of 100, Bronze/Silver/Gold medals, XP / pilot levels, flight history, six offline challenges, and share-score text.
- Original synthesized audio (no sound files).
- Progress stored only in `localStorage` under the key `skyverse.v1`.

Shown but locked as “coming soon”: extra aircraft (Sparrow T1, Swift X) and extra locations (Dune City, Metro Island, Riverside, Palm Atoll, Frost Peaks).

The original design guidelines also mentioned Google Sign-In, global leaderboards, ICAO airport search (YPAD, YSSY, EGLL, and others) and career ranks. Those were **not** implemented. There is no real authentication.

The in-app privacy text still says “No ads, no tracking”. That will need to change before a store build that shows an AdMob interstitial (see section 5). The support address `support@skyverse.app` is a placeholder; CarVee and Remry use `deepaul781@gmail.com`.

## 2. Stack

| Layer | What v1 actually uses |
| --- | --- |
| UI | React 19, TypeScript, Create React App + CRACO, React Router 7, Tailwind, shadcn/Radix, lucide-react, sonner, zustand (declared), TanStack Query (wired, unused by the game) |
| 3D | three.js 0.170 and `@react-three/fiber` 9 (no drei). Models and textures are procedural. |
| Audio | Web Audio API, generated in `frontend/src/game/audio.ts` |
| Persistence | `frontend/src/game/storage.ts` → `localStorage` |
| Backend | FastAPI `backend/server.py` exposes only `GET /api/` and returns a health message. The game never calls it. `axios` is in `package.json` but is not imported by game code. |
| Database | A local Mongo URL was present in the Emergent `.env`. The current `server.py` does not connect to Mongo. |

Preview URL used during development (do not ship this in the app): `https://skyverse-cockpit.preview.emergentagent.com`.

## 3. Secrets found in the Emergent export, and how they were handled

Nothing in the export was a production password or cloud credential. These files and values were kept **out of git**:

| Item | What it was | Handling |
| --- | --- | --- |
| `backend/.env` | `MONGO_URL=mongodb://localhost:27017` (no username or password), `DB_NAME` (a local test name), `CORS_ORIGINS=*` | Not copied into the working tree. Placeholders only in `.env.example`. |
| `frontend/.env` | `REACT_APP_BACKEND_URL` pointed at the Emergent preview host, plus CRA dev flags (`WDS_SOCKET_PORT`, `ENABLE_HEALTH_CHECK`, `TSC_COMPILE_ON_ERROR`) | Not copied. Placeholders in `frontend/.env.example`. |
| `memory/test_credentials.md` | Empty Emergent template, no accounts | Excluded and gitignored. |
| PostHog project key in `frontend/public/index.html` | Client key initialising Emergent’s analytics host `https://ap.emergent.sh` (session recording enabled) | Removed from `index.html` before the first commit. Do not put it back. |
| `EMERGENT_LLM_KEY` | Not present in this export | Documented as unused. Do not add one. |

The raw extract remains at `/workspace/skyverse/raw` (local box only, not in git) if we ever need to compare.

The root `.gitignore` now ignores `.env`, `.env.*` (except `.env.example`), keystores, certificates, Emergent recordings, and native build products.

## 4. Everything still tied to Emergent, and the plan to remove each one

| Tie | Where | Plan |
| --- | --- | --- |
| Emergent preview hosting and URL | Historical `REACT_APP_BACKEND_URL`; preview `*.preview.emergentagent.com` | Do not load this URL in the iOS WebView. Bundle the CRA production build. The game does not need a backend. |
| `@emergentbase/overlay` and `@emergentbase/visual-edits` | `frontend/package.json` (tarballs from `assets.emergent.sh`) and `frontend/craco.config.js` (dev-server only) | Remove the packages and the CRACO hooks on the iOS branch. They are already fail-open if missing, but they must not ship. |
| `https://assets.emergent.sh/scripts/emergent-main.js` | Was in `index.html` | Already removed. |
| PostHog snippet → `https://ap.emergent.sh` | Was in `index.html` | Already removed (also a key). No replacement analytics planned for v1. |
| Meta description “A product of emergent.sh” | Was in `index.html` | Replaced with a Skyverse description. |
| `frontend/plugins/health-check/` | Emergent preview health probe used by CRACO | Safe to leave for local `yarn start`, or delete once CRACO is simplified. Not part of the production bundle unless the plugin injects it; confirm after `yarn build`. |
| `emergentintegrations==0.2.2` | `backend/requirements.txt` | Unused. Trim the backend requirements to FastAPI/uvicorn (and drop Mongo, JWT, boto3, etc.) or drop the backend folder from the iOS app entirely. |
| FastAPI + Mongo template leftovers | `backend/.env.example`, unused Python deps | Keep a tiny health server only if we want it later. The iOS app should not host or call it. |
| `.emergent/` (cron, testing runs, crash recordings) | Present in the raw export | Not copied into this repo and gitignored. |
| `test_result.md` and `src/constants/testIds/` | Emergent testing-agent protocol and selectors | Harmless in source. Can be retired later. Design-guidelines paths that mention Emergent test IDs can stay as history. |
| Google Fonts from `fonts.googleapis.com` | `index.html` | Not an Emergent service, but it is a network dependency. Bundle Barlow Condensed, Share Tech Mono and Nunito Sans locally before the store build so the app is fully offline. |
| CRA template comments and health overlay error shim | `index.html`, `craco.config.js` | Cosmetic. The DataCloneError shim can stay if it still helps. |

After those removals, SKYVERSE has no Emergent runtime, no Emergent hosting, and no Emergent keys.

## 5. iOS path and recommendation

### Does the frontend need the backend?

**No.** `server.py` itself says v1 runs fully offline; it only exposes a health check. Game code never reads `REACT_APP_BACKEND_URL` and never calls `axios`/`fetch` for gameplay. Aircraft, world, physics, audio, scores and settings are all client-side.

The iOS app can be a packaged web build with no server, no Mongo, and no LLM.

### Wrapper

**Capacitor is the right wrapper**, matching Emergent’s own note (“Proceed with Capacitor packaging”) and the project’s TECH_REPORT. Reasons:

- The app is already a React + three.js web app. Capacitor wraps the production static build in a WKWebView and adds native plugins.
- Expo/React Native would mean rewriting the renderer and UI. That is a much larger project and is not required to own or ship the same code.
- Cordova is the older equivalent; Capacitor is the maintained path.
- A plain Safari / “Add to Home Screen” PWA is not an App Store app.

Proposed identifiers (pending Apple Developer / App Store Connect approval):

- App name: **Skyverse**
- Bundle ID: `com.skyverse.app`
- Capacitor app id: `com.skyverse.app`

The TECH_REPORT mentioned `app.skyverse.game`. Use `com.skyverse.app` as requested, and keep that one ID everywhere.

The store build must serve **bundled** files. It must not point the WebView at the Emergent preview.

### Apple Guideline 4.2 (minimum functionality)

A thin shell around a website is a common 4.2 rejection. Risk is real if we only wrap a remote URL, or if the app does nothing a mobile browser cannot do.

This game already has more substance than a marketing site: a 3D flight sim with physics, scoring, cameras and local progress. To make that obvious as a native iOS app, add:

- Offline bundled assets (JS/CSS, hero image, and **local fonts**). No remote website, no Emergent preview.
- Full-screen immersive play: hide the status bar during flight, lock landscape in the cockpit, respect safe areas and the notch, keep the screen awake while flying.
- Haptics on engine start, takeoff, ring pass, landing, crash and important HUD buttons (`@capacitor/haptics`).
- Native splash, app icon, and the iOS share sheet for scores (already uses `navigator.share`).
- Optional later: device tilt, game controller, Game Center. Not required for v1.

Do not market it as “Flight Simulator 360” in a way that claims certified training. The About page already says it is arcade physics.

### One full-screen ad

- Network: Google AdMob, publisher `pub-7744663417583190` (same as CarVee).
- Format: one interstitial, **test unit** `ca-app-pub-3940256099942544/4411468910` until a real Skyverse iOS app unit is created (that creation needs a separate approval).
- Frequency: at most **once per session**, at a natural break: after a flight, when the results card is shown. Never at launch, never during flight, never on the first home-screen paint.
- Consent: App Tracking Transparency (`NSUserTrackingUsageDescription`) and Google UMP / Privacy & Messaging before any personalized ad request. If the person declines tracking, request a non-personalized or no-ad fill and still respect the once-per-session cap.
- Update the in-app privacy paragraph and the hosted privacy policy so they no longer say “No ads, no tracking”.
- AdMob app creation, production unit IDs, and `app-ads.txt` are **not** done in this pass.

### What still needs a Mac

`npx cap add ios` can generate the Xcode project on Linux. Compiling, signing, Simulator and TestFlight upload need Xcode on a Mac (or a hosted EAS/GitHub macOS runner later). No GitHub Actions workflow is added in this pass, and nothing is uploaded.

## 6. Legal pages (planned, not published)

Host a public GitHub Pages site the same way as CarVee (`deepaul781-svg/carvee-legal`), for example `deepaul781-svg/skyverse-legal`, with Privacy, Terms, Support and (when ads go live) `app-ads.txt`.

Do **not** publish that site until the copy is approved. App Store Connect will need:

- Privacy Policy URL
- Terms of Use (EULA or custom terms) because the app shows ads
- Support URL
- Copyright: © 2026 PRABHDEEP AULAKH

The in-app About page should link to those hosted pages once they exist, and must mention the interstitial, ATT, and on-device storage.

## 7. Approvals required before going further

None of the following has been done, and none should be done without an explicit OK:

1. Create the App Store Connect app and reserve bundle ID `com.skyverse.app`.
2. Create the AdMob iOS app under publisher `pub-7744663417583190` and a production interstitial unit.
3. Publish the `skyverse-legal` GitHub Pages site (privacy, terms, support, `app-ads.txt`).
4. Start any GitHub Actions / EAS / Xcode cloud build, or upload a TestFlight build.
5. Submit for App Review.
6. Switch the ad unit from Google’s test ID to a production ID.

Suggested store category: **Games → Simulation**, secondary **Games → Casual**. Age rating will need to include the presence of advertising and mild cartoon-style crash feedback, and “not made for kids” unless that decision is changed later.
