# SKYVERSE

An offline arcade flight simulator. Take off from Harbour Bay, fly the checkpoint rings, and land on runway 34.

SKYVERSE is a React + TypeScript + three.js web app that runs fully on the device. Scores, settings and flight history stay in local storage. There is no account, no server gameplay, and no paid API in v1.

This repository is the owned source extracted from the Emergent project “Skyverse Cockpit”. See [docs/SKYVERSE_INDEPENDENCE.md](docs/SKYVERSE_INDEPENDENCE.md) for the stack, remaining Emergent ties, and the plan to ship a free iOS app with one full-screen ad.

## Run locally

```bash
cd frontend
cp .env.example .env   # optional; the game does not call a backend
yarn install
yarn start             # http://localhost:3000
yarn build             # production bundle in frontend/build
```

The optional FastAPI health server in `backend/` is not used by the game. If you run it:

```bash
cd backend
cp .env.example .env
# python3 -m venv .venv && source .venv/bin/activate && pip install -r requirements.txt
# uvicorn server:app --reload --port 8000
```

## Planned iOS app

- Name: **Skyverse**
- Bundle ID proposal: `com.skyverse.app`
- Wrapper: Capacitor (see the `ios-capacitor` branch)
- Price: free, with one AdMob interstitial per session at a natural break (never at launch)
- Copyright: © 2026 PRABHDEEP AULAKH

Do not load the old Emergent preview URL inside the app. The store build must use the bundled web assets.

## Licence and assets

Game code is original to this project. 3D models are procedural primitives. The home hero image is original art in `frontend/public/assets/hero.jpg`. Sounds are synthesized in code. Support contact in the app (`support@skyverse.app`) is still a placeholder.
