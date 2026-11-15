# SKYVERSE — PRD

## Original problem (latest direction, June 2026)
Simplify SKYVERSE into a fun, lightweight, offline 3D arcade flying game for future App Store / Google Play release. v1 = one aircraft, one fictional environment, one runway, takeoff/landing, cockpit + exterior cameras, simple touch controls, clouds/basic weather, engine & landing sounds, scoring, menus & restart. Local progress, no accounts, no paid APIs. User budget: ~150 credits max.

## Architecture
- React 19 + TypeScript (CRA/craco) + three.js + @react-three/fiber (no drei). All game logic client-side.
- src/game: data.ts, world.ts (Harbour Bay layout, height map, rings, runway frame), sim.ts (arcade physics + scoring), audio.ts (Web Audio synth), storage.ts (localStorage)
- src/game/scene: GameScene (loop + camera rig), World, Plane, Cockpit, Sky, Weather
- src/pages: Home, Play, Menus (aircraft, location+weather, challenges, scores, settings, about/privacy)
- Backend: health endpoint only (not used by game).

## Implemented (2026-06)
- Full v1 loop verified: takeoff → 5 rings → landing assist → stop (scored 93/100 in automated physics run); frontend tested by testing agent (iteration_1), critical takeoff/landing-assist bug fixed.
- See /app/memory/TECH_REPORT.md for full feature list, licences and Capacitor publishing steps.

## Backlog
- P1: Bundle fonts locally (full offline), Capacitor iOS/Android project + real-device test, app icons/splash
- P1: Second/third aircraft (Sparrow T1, Swift X), more locations (Dune City, Metro Island, Riverside, Palm Atoll, Frost Peaks)
- P2: Daily challenges, device tilt / gamepad, replays
