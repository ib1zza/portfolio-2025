# SPA Routing & SEO

[← Back to README](./README.md)

There is no React Router. `Desktop` syncs `window.history` with the focused Finder item.

## Client routing

Helpers live in `src/utils/routing.ts`:

- `getFileSystemItemIdFromPath` / `getItemPathFromId`
- `ROUTE_METADATA` — titles, descriptions, and canonical URLs applied in `App` when focus changes (canonical root: `https://ib1zza.me`)
- `isStandaloneBadgePath` — **only** `/badge`
- `isStandaloneTestPath` — `/test` (haptics tester)
- `isExitSceneTestPath` — `/3d` (boots straight into the 3D exit scene)

`/badge-generator` maps to the Badge Generator **app** on the desktop. Do not treat it as the share page.

Deep links include apps (`/terminal`, `/puzzle`, `/macweb`, `/resedit`, `/sound`, …), folders, trash, work disks (`/3d-outlet-hd`, `/grokhotov-hd`, `/apex-hd`), and `/system-folder`. Direct 3D room access is available at `/3d`.

On mount, a matching item opens with the watch-cursor animation. After that, focus pushes the slug; closing everything returns to `/`. `hasRoutedRef` prevents the first focus effect from wiping the inbound path.

## Build-time HTML

`generate-seo-files` in `vite.config.mjs` still has its own `ROUTE_METADATA`. On `closeBundle` it writes:

- `dist/<route>/index.html` with title, description, canonical, OG, Twitter, JSON-LD
- `dist/sitemap.xml` and `dist/robots.txt`

**Keep `src/utils/routing.ts` and `vite.config.mjs` in sync** when you add a slug.

## HTML shell

- Visible `<main>` is rendered by React after boot.
- Crawlers without JS get a `<noscript><main>…</main></noscript>` in `index.html`.
- Do not put a `display: none` main inside `#root`; React replaces that node.

## Adding a route

1. File-system item + `PATH_TO_ITEM_ID` / `ITEM_ID_TO_PATH`.
2. `ROUTE_METADATA` in **both** `routing.ts` and `vite.config.mjs`.
3. `yarn build` and confirm `dist/<slug>/index.html` plus sitemap.

## Preview vs production

Vercel preview deployments may send `x-robots-tag: noindex` and SSO-redirect `manifest.webmanifest`. That is host protection, not app config. Judge SEO on the production host.
