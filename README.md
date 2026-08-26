# My App

React + TypeScript, scaffolded with Vite. PWA-enabled (installable, offline shell caching, service worker).

## Stack

- Vite + React + TypeScript
- react-router-dom for routing
- vite-plugin-pwa for the manifest + service worker

## Structure

```
src/
  api/         fetch client + typed API calls (adds a `*.api.ts` per resource as endpoints are wired up)
  components/  shared/reusable UI components
  pages/       one file per route/screen — this is where raw HTML gets converted into JSX
  routes/      AppRoutes.tsx — route table, wire new pages in here
  hooks/       shared custom hooks
  types/       shared TypeScript types/interfaces
```

## Getting started

```
npm install
cp .env.example .env   # set VITE_API_BASE_URL to point at the backend
npm run dev
```

## API layer

`src/api/client.ts` wraps `fetch` and expects the backend's standard response shape:

```json
{ "status": true, "message": "OK", "data": {} }
```

On `status: false` or a non-2xx response it throws `ApiError` with the backend's `message`, so calling code doesn't need to reach into raw responses. Build resource-specific calls on top of this client (e.g. `src/api/policy.api.ts`) rather than calling `fetch` directly from components.

## PWA

- Manifest + icons live in `public/` (`pwa-192x192.png`, `pwa-512x512.png`, `maskable-512x512.png` — currently solid placeholder color, swap for real branding).
- Service worker uses `autoUpdate` — new builds activate on next load automatically.
- `npm run build && npm run preview` to test PWA behavior (service worker is disabled in `npm run dev`).

## Scripts

- `npm run dev` — dev server
- `npm run build` — typecheck + production build
- `npm run preview` — preview the production build
- `npm run lint` — oxlint
