# Documentation

Guides for the architecture, systems, and maintenance workflows of this Macintosh desktop portfolio.

## Navigation

- [**Project Overview**](./project-overview.md)
  High-level product concept, tech stack, built-in apps, work disks, and aesthetic constraints.

- [**Architecture**](./architecture.md)
  How the desktop, stores, feature modules, and apps relate to each other.

- [**File Map**](./file-map.md)
  Directory index and where to look first for common tasks.

- [**Runtime Flow**](./runtime-flow.md)
  Boot, prefetch, window open/raise, sound, and desktop interaction.

- [**State Management**](./state-management.md)
  Zustand stores (`useFileSystem`, `useWindowManager`, menus, dialogs), types, and localStorage keys.

- [**UI System**](./ui-system.md)
  Desktop metaphor, dynamic topbar menus, cursors, balloon help, scaling, and style tokens.

- [**SPA Routing & SEO**](./routing-and-seo.md)
  Path-based deep links, `/badge` vs `/badge-generator`, and static HTML metadata.

- [**Apps**](./apps.md)
  Built-in applications and how they register in windows and menus.

- [**Finder Heights and Picture Disk**](./2026-12-26-picture-disk.md)
  A Russian walkthrough of the shop windows, filmstrip, GIF export and Work Index exchange, with local WebGL measurements.

- [**Macintosh · 27 December handoff**](./2026-12-27-macintosh.md)
  A short continuation note for the one-bit UI pass, app keyboard and focus behavior, and owner checks.

- [**Assets and Models**](./assets-and-models.md)
  `public/` conventions and the SVGO optimization pipeline.

- [**Build and Deployment**](./build-and-deployment.md)
  Yarn scripts, Vite chunks, Vercel headers, and GitHub Pages.

- [**Agent Guide**](./agent-guide.md)
  Safe edit rules for AI agents and developers.

- [**Easter Eggs**](./easter-eggs.md)
  Nine implemented secrets culminating in the 3D room exit experience.

- [**Testing Coverage Plan**](./plans/plan-testing-coverage.md)
  Roadmap toward higher unit and E2E coverage.

- [**Topbar Dynamic Features**](./plans/topbar-dynamic-features.md)
  Original ideas. App-specific File/Edit/custom tabs are implemented via `useMenuStore`.

- [**Topbar Implementation Plan**](./plans/topbar-dynamic-features-implementation-plan.md)
  Historical plan. See `useFocusedAppMenu` for the current API.

- [**Maintenance**](./maintenance.md)
  Dependencies, docs, bundle review, SVG cleanup, and accessibility.
