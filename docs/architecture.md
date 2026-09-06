# Architecture

[← Back to README](./README.md)

The app is a React + Zustand SPA. Presentation (desktop, windows) is separate from the virtual file system and from feature modules (sound, balloons, eggs, scrapbook).

## Layers

1. **State:** Zustand stores for files, windows, menus, and system dialogs.
2. **UI:** Desktop, Topbar, Window chrome, UIKit.
3. **Apps / documents:** Content inside windows, including isolated R3F canvases.
4. **Features:** Domain logic that is not a window (`src/features/`).

## Major systems

### Boot

`index.html` preloads fonts and exposes a `<noscript>` SEO fallback. `App` shows the Hello loader, then lazy-mounts `Desktop`. After the loader hides, idle-time prefetch loads Window chrome and every app via `lazyWithPreload`. Reduced-motion skips the 3s production boot delay.

### Desktop and windows

`Desktop` renders Finder icons from `useFileSystem` and windows from `useWindowManager`. Double-click opens or **raises** a window. Trash only accepts generated or custom-icon items (`src/store/fileSystem/trash.ts`).

### App menus

Focused apps register File/Edit overrides and extra tabs through `useMenuStore` / `useFocusedAppMenu`. The Topbar reads that store; apps do not import Topbar.

### Sound

`soundManager` is a singleton Web Audio graph. It initializes on first interaction, persists `{ enabled, volume, alertSound }`, and plays open/close, click, scroll, floppy, and alert cues.

```mermaid
flowchart TD
    subgraph State
        FS[useFileSystem]
        WM[useWindowManager]
        Menu[useMenuStore]
        Dialogs[useSystemDialogs]
    end

    subgraph UI
        Desktop[Desktop]
        Topbar[Topbar]
        Window[Window]
        Icons[Finder Icons]
        Balloons[Balloon Help]
    end

    subgraph Features
        Sound[soundManager]
        Eggs[EasterEggProvider]
        Scrap[useScrapbook]
    end

    FS --> Desktop
    WM --> Desktop
    WM --> Topbar
    Menu --> Topbar
    Desktop --> Icons
    Desktop --> Window
    Desktop --> Balloons
    Icons -->|open or raise| WM
    Window -->|hosts apps| Apps[WindowAppContent]
    WM -->|open/close cues| Sound
    Eggs --> Desktop
    Scrap --> ScrapbookApp[Scrapbook]
```

## Feature modules (`src/features/`)

| Module | Role |
| --- | --- |
| `easter-eggs/` | Six secrets, progress persistence, overlays |
| `balloon-help/` | Hover balloons and copy |
| `scrapbook/` | Clipping store |
| `macweb/` | Snapshot page catalog |
| `resedit/` | Resource catalog |
| `dither/` | Shared photo dither settings |
| `disk-copy/` | Resume / disk export helpers |

## 3D

`ModelViewerApp`, `ProjectModelViewer`, dithered video/camera use isolated R3F or raw Three.js contexts. They must stay lazy so Three.js is not on the first paint.

## Deployment

Vite emits a static SPA. Vercel rewrites unknown paths to `index.html`, caches hashed assets, and sets HSTS, `X-Frame-Options`, and `Cross-Origin-Opener-Policy`.
