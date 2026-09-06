# Assets and Models

[← Back to README](./README.md)

## `public/`

Served at the site root. Do not hardcode `/…` in JS if the app can run under a GitHub Pages base; use `getAssetPath()`.

| Folder | Contents |
| --- | --- |
| `icons/` | Finder and app SVGs, including Space Invaders frames |
| `cursors/` | Public copies of cursor SVGs |
| `fonts/` | ChiKareGo2, FindersKeepers (woff2 + ttf) |
| `models/` | `.glb` for Model Viewer |
| `projects/` | Project preview stills (often webp) |

Source-of-truth copies of many icons also live in `src/assets/` for Vite imports (SVGR / `?raw`).

## SVGO

`yarn optimize:svg` runs `scripts/optimize-svg.mjs` with `svgo.config.mjs`.

- Targets: `src/assets`, `public/icons`, `public/cursors`
- Skips SVG files that embed `<image>` or `data:image` (PNG-in-SVG cursors)
- `src/assets/svgOptimize.test.ts` rasterizes before/after to catch pixel diffs

After optimizing cursors, keep `#` encoded as `%23` in `svgToDataUri`.

## 3D models

Prefer compressed `.glb`. Large files delay Model Viewer, not the first desktop paint (the viewer is lazy).

## Deletion risk

Icons and models are often referenced as **strings** in `initialItems` and catalogs. TypeScript will not fail if you delete `public/icons/foo.svg`. Search the repo before removing a file.
