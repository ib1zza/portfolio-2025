# State Management

[← Back to README](./README.md)

Global state is Zustand. The file system implementation lives under `src/store/fileSystem/` and is re-exported from `src/store/useFileSystem.ts`.

## Core stores

### `useFileSystem`

Virtual Finder: folders, files, apps, links, **aliases**, and **system disks**.

- Owns *what exists* and icon positions.
- Split modules: `initialItems`, `types`, `trash`, `storage`, `resolveItem`, `generatedFiles`, career/skills/CV content.
- Persistence version **5** (`itemPositions`, `trashedItemIds`).

### `useWindowManager`

Open windows, bounds, z-order, focus.

- `openWindow` with an existing id **raises** that window and skips a second open sound.
- Persistence version **3**: `windowHistory` stores last size (position is no longer restored blindly).

### `useMenuStore`

Non-persistent. Focused apps push File/Edit overrides and `customTabs`. Cleared on blur.

### `useSystemDialogs`

About This Macintosh, Shut Down, Print, first-visit Welcome, and the post-shutdown screen.

### Other stores

- `useBalloonHelp` — enabled flag + hovered item
- `useOnboarding` — first-visit Welcome `seen` flag
- `useScrapbook` — clipping list
- `useDesktopDrop` — Finder drag targeting

## Important types

From `src/store/fileSystem/types.ts`:

```typescript
type FileSystemItem =
  | FolderItem
  | FileItem
  | LinkItem
  | AppItem
  | SystemItem
  | AliasItem;

interface AliasItem extends BaseItem {
  type: "alias";
  targetId: string;
}

interface SystemItem extends BaseItem {
  type: "system";
  systemType: "disk";
  children: string[];
}

interface AppItem extends BaseItem {
  type: "app";
  app:
    | "icon-painter"
    | "dither-studio"
    | "model-viewer"
    | "badge-generator"
    | "audio-player"
    | "video-player"
    | "space-invaders"
    | "portfolio-assistant"
    | "hypercard-stack"
    | "image-viewer"
    | "video-viewer"
    | "terminal"
    | "dither-camera"
    | "chooser"
    | "puzzle"
    | "scrapbook"
    | "sound"
    | "macweb"
    | "resedit";
  savedIconId?: string;
}
```

`resolveFileSystemItem` follows aliases before opening a window.

## Persistence keys

| Key | Version | Data |
| --- | --- | --- |
| `portfolio-2025-file-system` | 5 | Icon positions, trashed ids |
| `portfolio-2025-window-manager` | 3 | Last window sizes |
| `portfolio-2025-generated-files` | — | User-created Finder files |
| `portfolio-2025-icon-painter` | 1 | Active canvas |
| `portfolio-2025-icon-painter-desktop` | 1 | Saved desktop icons |
| `portfolio-2025-icon-painter-library` | 1 | Icon library |
| `portfolio-2025-photo-dither-settings` | — | Dither Studio / camera settings |
| `portfolio-2025-sound` | — | Volume, mute, alert (migrates `portfolio-2025-sound-enabled`) |
| `portfolio-2025-scrapbook` | — | Scrapbook clips |
| `portfolio-2025-balloon-help` | 1 | Balloon help on/off |
| `portfolio-2025-onboarding` | 1 | Welcome dialog `seen` |
| `portfolio-2025-fullscreen` | 1 | Fullscreen mode preference |
| `portfolio-2025-easter-egg-progress` | — | Found egg ids (up to 9 secrets) |
| `portfolio-2025-assistant-history` | — | Assistant chat |
| `portfolio-2025-space-invaders-high-score` | — | High score |

Writes go through throttled / versioned helpers in `src/utils/storage.ts`. Changing a persisted shape requires a version bump and a migrate path.

## Where state belongs

- **OS:** file system (`useFileSystem`), window manager (`useWindowManager`), system dialogs (`useSystemDialogs`), fullscreen (`useFullscreen`), onboarding (`useOnboarding`).
- **Secrets & Special Overlays:** `EasterEggContext` (`EasterEggProvider`) tracks ephemeral triggers, shift state, Pirate Mac toggle, and coordinates `requestExitExperience` to lock the desktop and mount the 3D room.
- **Focused chrome:** `useMenuStore` only while the app is focused.
- **App-private:** scrapbook, icon painter, sound singleton.
- **Ephemeral UI:** `useState` for hovers and open dropdowns.
