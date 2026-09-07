# UI System

[← Back to README](./README.md)

## Desktop metaphor

- **Desktop:** click-catcher, icon canvas, spatial keyboard nav (disabled while a window is focused).
- **Topbar:** Apple / File / Edit / Special, plus tabs the focused app registered. Mute and Balloon Help live here.
- **Windows:** drag, resize, zoom-to-fit, custom scrollbars.
- **Balloons:** System 7-style help on hover (`src/features/balloon-help/`). Off by default on coarse pointers.
- **Welcome:** first-visit system dialog (`src/features/onboarding/`) for sound, Balloon Help, an easter-egg tease, and a shortcut to `Mikhail.cv`. Re-open from Help → Welcome….

## Dynamic menus

Apps call `useFocusedAppMenu(windowId, customTabs, fileOverrides, editOverrides)`.

- Overrides replace File or Edit while that window is focused.
- `customTabs` append named menus (Tools, View, …).
- Blur clears the store so Finder menus return.

Historical write-up: [Topbar Dynamic Features](./plans/topbar-dynamic-features.md). The implementation is `useMenuStore` + `useFocusedAppMenu`.

## Window chrome and z-index

`src/constants/zIndex.ts` keeps Topbar, balloons, cursors, and system dialogs above windows. Open/close morph timing is `src/constants/windowAnimation.ts`. Content uses `lazyWithPreload` so the first open should not flash a Suspense fallback after idle prefetch.

## Scaling

CSS `--ui-scale`, not `transform: scale`:

- Coarse / mobile: `1`
- Fine pointer 769–1023px: `1.5`
- Fine pointer 1024px+: `2`

TypeScript mirrors this in `src/utils/uiScale.ts`. Use `ui()` in SCSS and `scaleUiValue` / `scaleUiSize` in JS. Keep true 1px borders and bitmap coordinates unscaled.

## Cursors

`src/utils/cursors.ts` injects `--cursor-default`, `--cursor-arrow`, and `--cursor-watch`. After SVGO, fills like `#000` must stay `%23` inside the data URI or CSS will clip the URL.

## Sound in the chrome

The Topbar mute button and Sound control panel share `soundManager`. Volume is 0–7 visually, 0–1 internally.

## Viewport, zoom, and fullscreen

- `index.html` uses `width=device-width, initial-scale=1, viewport-fit=cover` so Lighthouse and browser zoom work. Multi-touch pinch is still cancelled in script so the desktop layout does not scale under fingers.
- **Fullscreen Mode:** Managed by `src/hooks/useFullscreen.ts` with cross-browser prefixes and localStorage persistence (`portfolio-2025-fullscreen`). Toggleable via Welcome Dialog.
- **3D Exit Experience Overlay:** Rendered by `ExitSceneOverlay.tsx` over the desktop. Applies `inert` attribute to the desktop container to freeze interaction while keeping the cursor active.

## Safe UI changes

1. 1px black borders, dither, no soft shadows unless they are part of a System 7 control.
2. Layout math goes through scale helpers.
3. New reusable metrics belong in `index.scss` token groups.
4. Verify Motion open/close if you touch title bars or the Topbar height.
