# Agent Guide

[← Back to README](./README.md)

Rules for changing this System 6/7 desktop without breaking persistence, lazy loading, or the 1-bit look.

## Commands

```bash
yarn install
yarn dev
yarn build
yarn build:github
yarn lint
yarn lint:fix
yarn test
yarn test:e2e
yarn preview
yarn optimize:svg
```

## Architecture in one page

- Desktop metaphor: icons, windows, Topbar, balloons, procedural sound.
- Apps live in `src/components/` and register in `WindowAppContent` + file-system types.
- Cross-cutting logic lives in `src/features/` (eggs, scrapbook, MacWeb catalog, ResEdit catalog).
- Zustand: `useFileSystem` (v5), `useWindowManager` (v3), `useMenuStore`, `useSystemDialogs`.
- Three.js stays in lazy chunks (`three`, `react-three`).
- Idle `lazyWithPreload` warms windows so first open should not flash.

## Where to start

1. The task
2. [File Map](./file-map.md)
3. [Architecture](./architecture.md) and [State Management](./state-management.md)
4. This guide

## Choosing files

| Task | Start here |
| --- | --- |
| New icon / disk / alias | `src/store/fileSystem/initialItems.ts` |
| New app | component + `WindowAppContent.tsx` + `AppItem["app"]` + routing/SEO |
| App menus | `useFocusedAppMenu` |
| Trash policy | `src/store/fileSystem/trash.ts` |
| Raise vs open | `useWindowManager.openWindow` |
| Sound | `src/utils/soundManager.ts` |
| Cursors after SVGO | `src/utils/cursors.ts` |
| Deep link | `src/utils/routing.ts` **and** `vite.config.mjs` |

## Safe edit rules

1. Reuse `src/utils/` and `src/components/UIKit/` before adding primitives.
2. Use `src/constants/` for z-index, animation, breakpoints, window metrics.
3. Bump persistence versions when you change stored shapes. Users already have v5 file-system and v3 window history.
4. Keep `/badge` as the only standalone badge route.
5. Do not load Three.js from the desktop entry chunk.
6. After SVG optimize, never turn `%23` back into `#` in CSS data URIs.

## Performance

- Cache `querySelectorAll` results; do not query inside icon loops.
- Prefer `Set`/`Map` for membership instead of nested `.includes()`.
- Space Invaders shields: offscreen canvas + `clearRect`, not per-pixel `fillRect`.
- Cache `Intl.DateTimeFormat` (Topbar clock).
- Custom cursor: avoid full React re-renders on every `mousemove`.

## Aesthetic

Monochrome, 1px borders, pixel fonts. No soft shadows or non-system type unless the task asks for it. Scale layout through `ui()` / `scaleUiValue`.

## Verify

1. `yarn lint`
2. Targeted Vitest for the files you touched
3. `yarn dev`: drag, resize, open an already-open window (it should raise), mute sound, refresh persistence
4. If you added a route: `yarn build` and check `dist/<slug>/index.html`
