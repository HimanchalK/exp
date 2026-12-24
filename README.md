# Exp

Local-first personal expense tracker (PWA). Your expenses. Your device. Your control.

All data lives in IndexedDB on the device. There is no backend.

## Develop

```bash
pnpm install
pnpm dev          # http://localhost:5173 (service worker is off in dev)
```

## Nepali dates

`src/nepali/` is copied from [Nepali-date-picker](https://github.com/HimanchalK/Nepali-date-picker)
(commit `8d1467f`). Only the import lines differ, so to update, copy the files again and redo those.

## Check

```bash
pnpm typecheck && pnpm lint
pnpm test         # Vitest: dates, money, validation, CSV, backup, DB (fake-indexeddb)
pnpm exec playwright install chromium   # once
pnpm e2e          # Playwright on the production build, including offline flows
```

## Build

```bash
pnpm build        # outputs dist/ (static files + service worker)
pnpm preview      # serve dist/ locally to test the PWA
```

Live at https://hkexpense.netlify.app (also written in `public/robots.txt` and `public/sitemap.xml`).

Hosting: Netlify, configured in `netlify.toml`. It passes the site's own address into the build
(`VITE_SITE_URL`) for the canonical link and share preview; `.env` holds the local default.
