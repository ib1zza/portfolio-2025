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

## Vercel (`vercel.json`)

- Immutable cache on `/assets`, `/models`, `/projects`, `/fonts`, `/cursors`, `/icons`
- HTML: `must-revalidate` plus font preload / analytics preconnect `Link` headers
- Site-wide: `X-Frame-Options: DENY`, `nosniff`, HSTS, `Referrer-Policy`, **`Cross-Origin-Opener-Policy: same-origin`**
- SPA rewrite `/(.*)` → `/index.html` (with `/sw.js` passthrough)

Preview URLs may add `noindex` and SSO around the web manifest. Production should not.

## GitHub Pages

Use `yarn build:github` so `base` and `getAssetPath()` stay aligned with `/{repo}/`.
