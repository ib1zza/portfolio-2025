# Assets and Models

[← Back to README](./README.md)

## `public/`

Served at the site root. Do not hardcode `/…` in JS if the app can run under a GitHub Pages base; use `getAssetPath()`.

| Folder | Contents |
| --- | --- |
| `icons/` | Finder and app SVGs, including Space Invaders frames |
| `cursors/` | Public copies of cursor SVGs |
| `fonts/` | ChiKareGo2, FindersKeepers (woff2 + ttf) |
| `models/` | `.glb` for Model Viewer and 3D Exit Scene |
| `projects/` | Project preview stills (fully converted to WebP format) |

Source-of-truth copies of many icons also live in `src/assets/` for Vite imports (SVGR / `?raw`).

## Project media & WebP optimization

All project screenshots across `public/projects/` (`3d-outlet`, `simplex`, `silkworm`, `macintosh-portfolio`) are encoded in `.webp`. This cuts asset payload significantly compared to PNG while preserving 1-bit / high-contrast readability.

## SVGO

`yarn optimize:svg` runs `scripts/optimize-svg.mjs` with `svgo.config.mjs`.

- Targets: `src/assets`, `public/icons`, `public/cursors`
- Skips SVG files that embed `<image>` or `data:image` (PNG-in-SVG cursors)
- `src/assets/svgOptimize.test.ts` rasterizes before/after to catch pixel diffs

After optimizing cursors, keep `#` encoded as `%23` in `svgToDataUri`.

## 3D models

Prefer compressed `.glb`. Large files delay Model Viewer or Exit Scene, not the first desktop paint (both are lazy-loaded):

- `low-poly_macintosh_plus.glb`: Classic Macintosh Plus computer model for the 9th easter egg (Exit Experience). Contains CRT screen mesh targeted for live dynamic canvas texture mapping.
- `desk-lamp.glb`: Low-poly desk lamp (Poly Pizza) providing warm scene illumination.
- `logo.glb`, `logo2.glb`: Interactive 3D logos for Model Viewer and portfolio exhibits.

Credits for 3D model creators are documented in `About This Macintosh` and `Credits`.

## Deletion risk

Icons and models are often referenced as **strings** in `initialItems` and catalogs. TypeScript will not fail if you delete `public/icons/foo.svg`. Search the repo before removing a file.
