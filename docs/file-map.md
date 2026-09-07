# File Map

[← Back to README](./README.md)

Start here when you need to know which folder to open.

## Directory layout

```
/
├── index.html                  # Fonts, viewport, noscript SEO, empty #root
├── package.json
├── vite.config.mjs             # PWA, chunks, generate-seo-files
├── vercel.json                 # Rewrites, cache, security + COOP headers
├── svgo.config.mjs             # SVG optimize presets
├── scripts/optimize-svg.mjs    # yarn optimize:svg
│
├── public/                     # Served as-is (icons, cursors, fonts, models, projects)
├── tests/                      # Vitest setup, Playwright, benches
│
└── src/
    ├── main.tsx                # Root + CursorProvider + Analytics
    ├── App.tsx                 # Loader, standalone routes, lazy Desktop
    ├── constants/              # responsive, windowLayout, windowAnimation, zIndex
    ├── contexts/               # Cursor context
    ├── data/portfolio.ts
    ├── hooks/                  # Scale, haptics, fullscreen, focused app menu, dither, drop
    ├── utils/
    │   ├── assets.ts           # getAssetPath
    │   ├── routing.ts          # Slugs, standalone /badge /test /3d, ROUTE_METADATA
    │   ├── soundManager.ts     # Procedural Web Audio
    │   ├── cursors.ts          # SVG → CSS data URI (keep # as %23)
    │   ├── lazyWithPreload.ts
    │   ├── storage.ts
    │   ├── stageViewport.ts    # Stage bounds and canvas sizing
    │   └── uiScale.ts
    ├── store/
    │   ├── useFileSystem.ts    # Re-export
    │   ├── fileSystem/         # types, seed, trash, storage v5, aliases
    │   ├── useWindowManager.ts
    │   ├── useMenuStore.ts
    │   └── useSystemDialogs.ts
    ├── features/
    │   ├── easter-eggs/        # 9 secrets, EasterEggProvider, exit-scene/ (3D room)
    │   ├── onboarding/         # WelcomeDialog, useOnboarding
    │   ├── balloon-help/
    │   ├── scrapbook/
    │   ├── macweb/
    │   ├── resedit/
    │   ├── dither/
    │   └── disk-copy/
    ├── global/styles/
    └── components/
        ├── Desktop/
        ├── Topbar/
        ├── Loader/
        ├── Folder/             # Finder icons (including disks, aliases, trash, Time Machine)
        ├── Window/
        ├── WindowOpenAnimation/
        ├── CustomCursor/
        ├── SystemDialogs/
        ├── UIKit/
        └── …apps (IconPainter, DitherStudio, MacWeb, ResEdit, Puzzle, …)
```

## Utilities

| Module | Path | Notes |
| --- | --- | --- |
| Asset resolver | `src/utils/assets.ts` | Base-aware public URLs |
| Routing | `src/utils/routing.ts` | Path ↔ item id, standalone /badge /test /3d, client SEO copy |
| Sound | `src/utils/soundManager.ts` | Init on first gesture; persist volume/alert |
| Cursors | `src/utils/cursors.ts` | Do not decode `%23` back to `#` in data URIs |
| Lazy preload | `src/utils/lazyWithPreload.ts` | Idle prefetch, sync first paint |
| Storage | `src/utils/storage.ts` | Throttled + versioned localStorage |
| Fullscreen | `src/hooks/useFullscreen.ts` | Cross-browser fullscreen toggle + localStorage |
| Stage viewport | `src/utils/stageViewport.ts` | Viewport dimensions & coordinates for 3D snapshots |
| UI scale | `src/utils/uiScale.ts` | 1 / 1.5 / 2 |

## Where to look first

- **New desktop item:** `src/store/fileSystem/initialItems.ts` plus routing + `vite.config.mjs` SEO.
- **New app:** component folder → `WindowAppContent.tsx` → `AppItem["app"]` → seed item.
- **Menus:** `useFocusedAppMenu` in the app, `Topbar` only reads `useMenuStore`.
- **Trash rules:** `src/store/fileSystem/trash.ts`.
- **Window raise / bounds:** `src/store/useWindowManager.ts`.
- **Visual tokens:** `src/global/styles/` and `src/constants/`.
