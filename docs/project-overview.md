# Project Overview

[← Back to README](./README.md)

This project is an interactive 3D portfolio that recreates a classic Macintosh System 6/7-style desktop. It is both a skills showcase and a piece of interactive art.

## Tech Stack

- **Framework:** React 19
- **Build Tool:** Vite 7
- **Language:** TypeScript 5.9
- **State Management:** Zustand 5
- **3D Rendering:** React Three Fiber (`@react-three/fiber`) and Three.js
- **Animations:** Motion (`motion`)
- **Styling:** SCSS and CSS custom properties
- **PWA:** `vite-plugin-pwa`
- **SVG tooling:** SVGO (`yarn optimize:svg`)

## Product Concept

The site behaves like a small operating system in the browser.

- **Virtual Desktop:** Icons, folders, disks, aliases, and trash.
- **Finder-style Icons:** Drag, open, keyboard spatial navigation.
- **Window Management:** Movable and resizable windows; opening an already-open item raises it instead of spawning a duplicate.
- **Dynamic Topbar:** File/Edit and app-specific tabs come from the focused window via `useMenuStore`.
- **Procedural Sound:** Web Audio clicks, floppies, alerts, and open/close cues, with a Sound control panel.
- **Balloon Help:** Optional hover balloons in System 7 style.
- **Custom Pixel Cursors:** SVG data URIs injected on the document root.
- **Responsive UI Scaling:** `--ui-scale` at 1x / 1.5x / 2x.

## Built-in Apps

Creative tools, desk accessories, and System 7 utilities:

- **Icon Painter**, **Dither Studio**, **Dither Camera**, **Model Viewer**
- **Badge Generator** (standalone share page at `/badge` only)
- **Audio Player**, **Video Player**, **Simple Video Player**, **Image Viewer**
- **Terminal**, **Portfolio Assistant**
- **Space Invaders**, **Puzzle**
- **Scrapbook**, **Chooser**, **Sound**
- **MacWeb** (1-bit Mosaic-style project snapshots)
- **ResEdit** (read-only resource vitrine)

## Work Disks and System Folder

Career context is modeled as mounted disks and a System Folder:

- **3D Outlet HD**, **GROKHOTOV HD**, **ApexNovaTech HD** — aliases into current or past work
- **System Folder** — Extensions built from skills
- **Mikhail.cv** — one-page resume document

## Design Constraints

- **Monochrome / restricted palette:** dithered patterns and high-contrast chrome.
- **Pixel perfection:** no soft anti-aliasing on icons, cursors, or 1-bit tools.
- **Native feel:** windows should behave like OS windows, not generic cards.

Any UI change should stay inside this visual language.
