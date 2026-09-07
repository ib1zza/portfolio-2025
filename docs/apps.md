# Built-in Applications

[← Back to README](./README.md)

Apps are React components rendered inside the generic `Window` chrome. Register a new app in `src/components/Window/WindowAppContent.tsx` (`preloadedApps`), `src/store/fileSystem/types.ts` (`AppItem["app"]`), the file system seed, and routing/SEO maps.

## Creative tools

### Icon Painter

**Location:** `src/components/IconPainter/`

32×32 pixel editor with pencil, eraser, fill, undo/redo, and save-to-desktop icons.

### Dither Studio

**Location:** `src/components/DitherStudio/`

Applies Floyd–Steinberg, Bayer, and related algorithms. Settings persist in `portfolio-2025-photo-dither-settings`. Export can feed the Scrapbook. Image work is expensive — keep it off the critical path.

### Dither Camera

**Location:** `src/components/DitherCamera/`

Live webcam dither via `useThreeDither`, with snapshots.

### Model Viewer and Project Model Viewer

**Location:** `src/components/ModelViewerApp/`, `src/components/ProjectModelViewer/`

`.glb` inspection inside an R3F canvas. Project documents can embed a model block.

### Badge Generator

**Location:** `src/components/BadgeGenerator/`

QR-backed digital badge. The **share page is only `/badge`**. `/badge-generator` opens the desktop app, not the share view.

## Media

### Audio Player

**Location:** `src/components/AudioPlayer/`

Playback, volume, and visualizers.

### Video Player and Simple Video Player

**Location:** `src/components/VideoPlayer/`, `src/components/SimpleVideoPlayer/`

Dithered Three.js playback vs basic `<video>`. Looping is the default.

### Image Viewer

**Location:** `src/components/ImageViewer/`

Opens generated or Finder image files.

## System 7 utilities

### Terminal

**Location:** `src/components/Terminal/`

`cd`, `ls`, `cat`, `open`, `pwd`, `clear`, `matrix`, `exit`/`logout`, history, tab completion. Deep links such as `/terminal` open the app. `matrix` is easter egg #6; `exit` / `logout` invokes the 9th easter egg (Exit Experience 3D room).

### Portfolio Assistant

**Location:** `src/components/PortfolioAssistant/`

Natural-language search over projects, CV, and eggs (`assistantSearch.ts`). History is stored in `portfolio-2025-assistant-history`.

### Welcome Dialog & System Dialogs

**Location:** `src/features/onboarding/`, `src/components/SystemDialogs/`

- **Welcome Dialog:** System 7 onboarding dialog on first visit (`portfolio-2025-onboarding`), offering quick toggles for system sounds, volume slider (0–7), Balloon Help, fullscreen mode toggle, and direct navigation to `Mikhail.cv`.
- **About This Macintosh:** System information, memory allocation bars, 3D model attributions (credits to Poly Pizza & Sketchfab creators), and the Option-click Pirate Mac easter egg.

### Chooser

**Location:** `src/components/Chooser/`

Classic Chooser UI over Telegram, GitHub, email, and VK.

### Sound

**Location:** `src/components/SoundControlPanel/`

Volume (7 steps), alert preset (chime / click / floppy / trash), mute. Backed by `src/utils/soundManager.ts`.

### MacWeb

**Location:** `src/components/MacWeb/`

1-bit Mosaic-style browser of local project snapshots. **Open Live** leaves the desktop for the real site. Page catalog: `src/features/macweb/macWebPages.ts`.

### ResEdit

**Location:** `src/components/ResEdit/`

Read-only catalog of cursors, fonts, dialogs, dither code, and Finder icons (`src/features/resedit/resEditCatalog.ts`).

## Desk accessories

### Puzzle

**Location:** `src/components/Puzzle/`

15-puzzle with a Happy Mac picture, optional tile numbers, and Autosolve.

### Scrapbook

**Location:** `src/components/Scrapbook/`

Clippings from Dither Studio, Icon Painter, and the camera. Persist key: `portfolio-2025-scrapbook`. Supports clipboard copy and drag-out as a generated Finder file.

### Space Invaders

**Location:** `src/components/SpaceInvaders/`

1-bit arcade clone with destructible shields on an offscreen canvas and a persisted high score.

## Integration rules

1. **No chrome:** apps render inside `WindowAppContent`. Do not draw a second title bar.
2. **Menus:** when focused, call `useFocusedAppMenu(windowId, customTabs, fileOverrides, editOverrides)`.
3. **Assets:** resolve `public/` URLs with `getAssetPath()`.
4. **Idempotent open:** `openWindow` raises an existing window of the same id; play the open sound only on first open.
