# UI System

[← Back to README](./README.md)

## Desktop metaphor

- **Desktop:** click-catcher, icon canvas, spatial keyboard nav (disabled while a window is focused).
- **Topbar:** Apple / File / Edit / Special, plus tabs the focused app registered. Mute and Balloon Help live here.
- **Windows:** drag, resize, zoom-to-fit, custom scrollbars.
- **Balloons:** System 7-style help on hover (`src/features/balloon-help/`). Off by default on coarse pointers.
- **Welcome:** first-visit system dialog (`src/features/onboarding/`) for sound, Balloon Help, an easter-egg tease, and a shortcut to `Mikhail.cv`. Re-open from Help → Welcome….

## One-bit controls

The selected visual reference is [Classic Macintosh UI Kit](https://www.figma.com/design/UrcyKGYWh0r7Co5j2bTwnF/Classic-Macintosh-UI-Kit--Community-?node-id=0-1). Its selected components are available without Dev Mode. Keep the current one-bit system: black and white for active content, with gray labels for unavailable actions. Disabled state should remain readable without relying on color alone.

`PopupSelect` (`src/components/UIKit/PopupSelect/`) is the shared custom picker. It opens from its trigger, places focus on the selected enabled option (or the first enabled option), and returns focus to the trigger after selection or Escape. Up/Down move through enabled options; Home/End jump to the first/last enabled option. Keep disabled options out of keyboard navigation. Use the native `MacSelect` where browser-native selection is the intended control.

## Window focus and keyboard input

When focus returns from another window or a system menu, the active window restores its last usable control. Switching between windows does not reset that control position. Inactive windows leave the tab order; when no window is active, focus inside the old window is cleared. Dialogs and tours can restore their own focus after closing.

Clockwork shortcuts are handled by `src/components/Clockwork/Clockwork.tsx`: arrow keys rotate gravity; Space toggles Play/Pause outside buttons; B drops a ball, R rewinds by two seconds, and L toggles the recorded loop. On the focused workbench canvas, arrows move its keyboard cursor (Shift uses a smaller step); Enter or Space starts or completes the selected tool, and Escape cancels an in-progress edit. Inputs keep their own text and range controls keep their native keyboard behavior.

`LatinInput` in `src/components/UIKit/MacTextInput/` accepts printable ASCII for new edits. Filtering applies to inserted, pasted, and composed text; existing values are not rewritten when the control opens. Multiline fields keep line breaks. With `rejectMixed`, a rejected insertion is discarded as a whole; otherwise valid ASCII in a mixed insertion can be kept and the field shows a brief hint. Preserve this distinction when using it for names that may already contain non-ASCII characters.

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
