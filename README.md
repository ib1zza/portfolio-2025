# Classic Macintosh Portfolio (2026)

An interactive, immersive 3D portfolio that recreates a classic Macintosh System 6/7-style desktop environment. Built with React 19, Vite 7, TypeScript 5.9, Zustand 5, Motion, and React Three Fiber.

---

## Documentation

All developer documentation lives in `docs`:

**[Project Documentation](./docs/README.md)**

### What's inside

- [**Project Overview**](./docs/project-overview.md): Concept, stack, apps, and 1-bit constraints.
- [**Architecture**](./docs/architecture.md): Stores, features, and data flow.
- [**File Map**](./docs/file-map.md): Directory layout and where to start.
- [**State Management**](./docs/state-management.md): Zustand stores, types, and persistence keys.
- [**UI System**](./docs/ui-system.md): Desktop metaphor, menus, scaling, cursors, balloon help.
- [**Built-in Applications**](./docs/apps.md): Icon Painter, Dither Studio, MacWeb, Puzzle, Scrapbook, and the rest.
- [**Finder Heights and Picture Disk**](./docs/2026-12-26-picture-disk.md) covers the exhibition, filmstrip, GIF and Work Index exchange in Russian.
- [**SPA Routing & SEO**](./docs/routing-and-seo.md): Deep links, standalone `/badge`, and build-time metadata.
- [**Agent Guide**](./docs/agent-guide.md): Commands and safe-edit rules.
- [**Easter Eggs**](./docs/easter-eggs.md): Nine desktop secrets, including Terminal Matrix and the 3D Exit Experience.
- [**Testing Plan**](./docs/plans/plan-testing-coverage.md): Coverage roadmap.

---

## Quick Start

```bash
# Install dependencies
yarn install

# Start development server
yarn dev

# Production build
yarn build

# Unit tests
yarn test

# Lint
yarn lint

# Compress SVG icons and cursors
yarn optimize:svg
```
