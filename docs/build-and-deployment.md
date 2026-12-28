# Build and Deployment

[← Back to README](./README.md)

## Commands

| Command | Purpose |
| --- | --- |
| `yarn install` | Dependencies (Node >= 22) |
| `yarn dev` | Vite HMR (`--host`) |
| `yarn build` | `tsc -b` + Vite + SEO HTML + sitemap |
| `yarn build:github` | Same with GitHub Pages base |
| `yarn preview` | Serve `dist/` |
| `yarn lint` / `yarn lint:fix` | ESLint |
| `yarn test` | Vitest |
| `yarn test:e2e` | Playwright |
| `yarn optimize:svg` | SVGO over icons and cursors |
| `yarn storybook` | Component workbench |

## Vite (`vite.config.mjs`)

- `@` → `src/`
- SCSS injects `vars` / `mixins` and `$public-base`
- Manual chunks: `react-vendor`, `three`, `react-three`, `motion-vendor`
- `sourcemap: false` in production
- PWA via `vite-plugin-pwa` (`injectRegister: "script-defer"`)
- `generate-seo-files` writes per-route HTML, sitemap, robots

## Offline desktop

Run `node --test tests/offline.test.mjs` after `yarn build` with Playwright Chromium installed. The test starts its own preview server, waits for service worker control, then checks offline navigation, browser history and MacWeb images. The Vite dev server has no worker.

[Workbox settings](../scripts/offline.mjs) keep route HTML on the network while online. When navigation fails, the worker serves the cached desktop shell. The first visit needs connectivity to populate the cache. MacWeb falls back to a smaller preview until it has cached the full snapshot for that revision. The exit scene's GLB models enter the cache on first use. Browser storage eviction can remove cached assets.

## Vercel (`vercel.json`)

- Immutable cache on `/assets`, `/models`, `/projects`, `/fonts`, `/cursors`, `/icons`
- HTML: `must-revalidate` plus font preload / analytics preconnect `Link` headers
- Site-wide: `X-Frame-Options: DENY`, `nosniff`, HSTS, `Referrer-Policy`, **`Cross-Origin-Opener-Policy: same-origin`**
- SPA rewrite `/(.*)` → `/index.html` (with `/sw.js` passthrough)

Preview URLs may add `noindex` and SSO around the web manifest. Production should not.

## GitHub Pages

For a subdirectory deployment, set `VITE_BASE_PATH` in the build environment to the full path with leading and trailing slashes, e.g. `/portfolio/`. Run `yarn build:github` and serve the output at that path. The default base is `/`. Use [appPath and withoutBase](../src/utils/appPath.ts) for in-app routes and `getAssetPath()` for public assets. Verify direct navigation, Back and the offline test against the same base.

## Paired Studio builds

The GitHub Pages build for https://ib1zza.me uses `.env.github` to pair with https://work-index-pi.vercel.app. Set `VITE_MACINTOSH_URL=https://ib1zza.me` in the Work Index production environment on Vercel. Use the final domain without the www redirect. The standalone Macintosh build and pull request previews do not load this file.

Direct guest exhibitions require two distinct, trusted, configured origins. Set `VITE_WORK_INDEX_URL` on the Macintosh build (for local preview, `http://127.0.0.1:5194`) and `VITE_MACINTOSH_URL` on the Work Index build (`http://127.0.0.1:4187`). Use final HTTPS origins for deployment. These variables are build inputs, never secrets. The manual picture disk remains available without them.

Leave both variables unset for independent deployments. Macintosh contacts the Work Index renderer only when its build has an explicit partner origin and a visitor opens a print invitation at the desktop root. Use a bare origin for `VITE_WORK_INDEX_URL`. Macintosh appends `/studio/plates/` when opening the renderer. Rebuild each project after changing its variable.

For an invitation, the Work Index link carries only canonical print recipes in the fragment, including any Type Loom word. Macintosh consumes the fragment and asks the configured Work Index `/studio/plates/` renderer for temporary pictures. The response is bound to the exact frame, origin and request. Keep the renderer reachable as a separate HTML document. Do not remove COOP or relax message origin checks to enable a preview. From the Work Index root run `node --test tests/exhibition.local.mjs` against the local pair.
