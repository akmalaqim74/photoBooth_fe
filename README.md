# Halfsies — Couple's Photo Booth PWA

Real implementation of the **v3 "booth"** design (`Photobooth PWA v3 booth.dc.html`, in `Couple's Photo Booth PWA/`). This repo is the frontend; the backend is `../yorozuya_be` (Express + Supabase, already built — auth, pairing, booth/capture, archive, stats).

React + TypeScript, scaffolded with Vite. PWA-enabled (installable, offline shell caching, service worker).

## Stack

- Vite + React + TypeScript
- react-router-dom for routing
- zustand for session state (auth token + profile)
- vite-plugin-pwa for the manifest + service worker
- No realtime/websocket layer on the backend — cross-device pairing and partner-activity updates use polling (`src/hooks/usePolling.ts`), not push.

## Structure

```
src/
  api/         *.api.ts per backend resource (auth, pair, booth, archive, stats), built on client.ts
  components/  ui.tsx (Shell/buttons/TabBar/BulbRow), FilmFrame.tsx (the two-seat photo frame)
  constants/    theme.ts — Look/Paper/Sticker/Slot presets, mirrored from the backend's config/constants.ts
  hooks/        useCamera.ts (getUserMedia + capture-to-Blob), usePolling.ts
  pages/       one per screen: Auth, Lock, Pair, Today, PickLook, Capture, Waiting, Strip, Archive, Us
  routes/      AppRoutes.tsx + RequireAuth.tsx (redirects to /auth when logged out)
  state/       session.ts — zustand store, hydrates from a stored JWT on load
  types/       domain.ts — mirrors the backend's domain.types.ts response shapes
```

## Getting started

```
npm install
cp .env.example .env   # VITE_API_BASE_URL should point at yorozuya_be, e.g. http://localhost:3000/api/v1
npm run dev
```

Backend: `cd ../yorozuya_be && npm run dev` (needs its own `.env` with real Supabase credentials — already configured on this machine).

## Auth

Real email/password accounts (not anonymous device identity) — the backend has no anonymous-auth path. `POST /auth/register` / `POST /auth/login` return a JWT (7-day expiry, no refresh flow); it's stored in `localStorage` and sent as `Authorization: Bearer <token>`.

## API layer

`src/api/client.ts` wraps `fetch` and expects the backend's standard response shape:

```json
{ "status": true, "message": "OK", "data": {} }
```

On `status: false` or a non-2xx response it throws `ApiError` with the backend's `message`. It also detects `FormData` bodies (used by `booth.api.ts`'s photo upload) and skips JSON-encoding/Content-Type for those.

## PWA

- Manifest + icons live in `public/` (`pwa-192x192.png`, `pwa-512x512.png`, `maskable-512x512.png` — currently solid placeholder color, swap for real branding).
- Service worker uses `autoUpdate` — new builds activate on next load automatically.
- `npm run build && npm run preview` to test PWA behavior (service worker is disabled in `npm run dev`).

## Scripts

- `npm run dev` — dev server
- `npm run build` — typecheck + production build
- `npm run preview` — preview the production build
- `npm run lint` — oxlint
