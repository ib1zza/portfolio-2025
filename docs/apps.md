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

In Dither Studio, choose **Copy to Scrapbook** to open the new picture. **Slide Show…** starts with the selected picture. On a desktop with WebGL 2 the room projects the picture above the Macintosh. **Full image** switches to a flat view, also used on touch screens or if the renderer fails. Use arrows or swipe in flat view. Esc returns to the previous view. The show leaves the Terminal exit sequence and secret progress alone.

**Light Table…** orders pictures with ↑ and ↓. Minus moves a picture to the shelf without deleting the original. Plus adds it back. The tray stores only IDs under `portfolio-2025-scrapbook-tray-v1`. **Use all** restores Scrapbook order. **Play tray** starts at the first included picture. **Contact Sheet PNG** downloads a numbered one-bit proof of that selection. The system memo stays out of slides and sheets.

### Print Lab, Clockwork and Finder Heights

Open these apps from the Apple menu or Applications. Each runs in a movable, resizable desktop window. Click a menu title to keep it open or hold the mouse button and release it over a command. Closing an app opened from Finder Heights returns you to the same part of town.

- **Print Lab** (`/print-lab`) offers Neva Nights, Wire Knot and Type Echo. Drag the print to steer the scene. **Save PNG** downloads the frame. **Save strip** prints three phases side by side, with the current frame in the middle. **Copy to Scrapbook** saves a copy for projection.
- **Clockwork** (`/clockwork`) runs Twin drive, Orrery and Cascade. Draw rails, rotate gravity, slow the motion or rewind it. **Loop** or L replays the last eight seconds. Play and Pause control playback, and editing a recorded frame stops the loop.
- **Finder Heights** (`/finder-heights`) connects nine stops by tram and ferry. On the map, use the wheel or pinch to zoom at the pointer. Drag to pan and choose Map again to reset. Click a building to inspect it. Click again to open the app.
  - Choose **Walk** or press W to enter the street. Use WASD to move, Shift to run and drag to turn. On touchscreens, steer with the stick and use a second finger to look around. E or Enter activates the door or tram in view. Return to Map and choose the compass marker to resume the same walk.
  - In **Tram**, look around by dragging and press E to get off at the platform or request the next stop. Choose **Ferry** to follow the boat from above. Esc goes back through the stop, map and desktop.
  - **Save postcard** downloads a PNG. **Copy postcard to Scrapbook** adds the framed picture to your album and opens it. Both commands are in the File menu. A link such as `/finder-heights?ride=Walk&stop=about&night=1` starts at the same address after dark. When WebGL2 is unavailable the original 2D view remains usable.

### Space Invaders

**Location:** `src/components/SpaceInvaders/`

1-bit arcade clone with destructible shields on an offscreen canvas and a persisted high score.

## Integration rules

1. **No chrome:** apps render inside `WindowAppContent`. Do not draw a second title bar.
2. **Menus:** when focused, call `useFocusedAppMenu(windowId, customTabs, fileOverrides, editOverrides)`.
3. **Assets:** resolve `public/` URLs with `getAssetPath()`.
4. **Idempotent open:** `openWindow` raises an existing window of the same id; play the open sound only on first open.
