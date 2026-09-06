# Runtime Flow

[← Back to README](./README.md)

## 1. Boot

1. The browser loads `index.html` (font preloads, viewport, optional `<noscript>` main).
2. `main.tsx` mounts `CursorProvider`, `App`, and Vercel Analytics.
3. Zustand hydrates file-system and window history from localStorage.
4. `soundManager.init()` registers a first-gesture AudioContext unlock.
5. Production shows the Hello loader for 3s unless `prefers-reduced-motion`. Desktop mounts underneath, then the loader is removed.
6. After hide, `requestIdleCallback` prefetches Window chrome and every `preloadedApps` / docs / egg overlay.

Standalone paths skip the desktop:

- `/badge` — Badge share page
- `/test` — haptics tester

`/badge-generator` is **not** standalone; it opens the Badge Generator window on the desktop.

## 2. Desktop render

1. `--ui-scale` is applied from pointer and viewport.
2. Desktop items (folders, apps, files, aliases, disks) render as Finder icons.
3. Open window ids render `WindowContainer` (preloaded if the idle pass finished).
4. Balloon Help, system dialogs, and the easter-egg host sit on the desktop tree.
5. The shell is a `<main aria-label="Macintosh desktop">` landmark.

## 3. Opening and raising windows

1. Double-click or `open` from Terminal / ResEdit calls `openWindow(id, …)`.
2. If that id is already open, the window is focused and brought to front; the floppy/open cue does not replay.
3. Otherwise a new instance is created, cascaded, fitted to the viewport, and Motion morphs from the icon.
4. Deep links (`/terminal`, `/macweb`, work-disk slugs, …) run the same open path on first mount.

## 4. Focus and chrome

- Focus updates z-index, Topbar menus (`useFocusedAppMenu`), and the URL slug.
- Spatial arrow-key navigation on the desktop is off while a window is focused.
- Global click/interaction listeners use the **capture** phase so `stopPropagation` inside windows does not swallow desktop/sound handlers.

## 5. Closing

Close plays a distinct close cue, runs the reverse morph, then drops the window from `useWindowManager`.

## 6. Cursors

Fine pointers hide the native cursor and draw an SVG overlay. Coarse pointers and standalone routes keep the native cursor. Cursor CSS variables are data URIs; hash fills stay encoded as `%23`.
