# BUFF

Mobile-only, installable, offline-first personal gym PWA. Plan weekly movement coverage, assemble workouts spontaneously, log sets, and retain working weights. Not a social fitness product.

## Stack

- Nuxt 4 (static SPA, `ssr: false`)
- Vue 3 + TypeScript + Pinia
- Dexie / IndexedDB
- `@vite-pwa/nuxt`
- Custom CSS (Teenage Engineering–inspired instrument UI)
- Self-hosted IBM Plex Mono, Jacquard 12 (Buff wordmark), Bitcount Prop Single (readouts)

## Requirements

- Node.js **≥ 22.22** (Nuxt 4.7 engine requirement)
- npm 10+

## Setup

```bash
npm install
npm run dev
```

Open the printed local URL (typically `http://localhost:3000`) on a phone-sized viewport.

## Scripts

| Command | Purpose |
|---|---|
| `npm run dev` | Dev server with PWA enabled |
| `npm test` | Unit tests (progress + week dates) |
| `npm run generate` | Static production build to `.output/public` |
| `npm run preview` | Preview the production build |

## Deploy

Deploy the static output over **HTTPS** (required for service workers / installability).

**Vercel**

```bash
npx vercel --prod
```

Or connect the repo and set the build command to `npm run generate` and output to `.output/public`.

Any static host works: Netlify, Cloudflare Pages, GitHub Pages (with HTTPS), etc.

## Install on iPhone (Safari)

1. Open the HTTPS URL in **Safari** (not Chrome/Firefox wrappers).
2. Load the app once online so the service worker caches the shell + fonts.
3. Tap **Share** → **Add to Home Screen**.
4. Open **BUFF** from the home screen (standalone display).
5. After the first load, logging works offline. Export backups from **Settings** — browser storage can still be cleared by iOS.

## Offline behaviour

- App shell, icons, and self-hosted fonts are cached by the service worker.
- Exercise text guides are stored in IndexedDB and available offline.
- Verified external demonstration links require internet and open outside the app.
- Service worker updates prompt before activating; confirm if a session is active.

## Data

All data stays on-device. **Settings → Export JSON** / **Import JSON** for backup and restore. Schema version is included in the payload.

## Development notes

- Domain logic lives in `shared/` (dates, progress, seed, db types).
- UI lives in `app/`.
- Seed library includes strength slots, mobility, cardio, and offline guides. External demo URLs are only shown when `verifiedAt` is set.
- Progress is derived from set logs; warm-ups and deleted sets are excluded.
