# Maintenance Workflows

[← Back to README](./README.md)

This document outlines common maintenance workflows for keeping the project healthy over time.

## Dependency Updates

When updating dependencies (especially React, Zustand, Three.js, or Motion):

1. **Review Breaking Changes:** Check the changelogs of major libraries.
2. **Run Tests/Lint:** Ensure `yarn lint` passes without errors.
3. **Verify 3D Contexts:** Updates to `@react-three/fiber` or `three` frequently cause subtle breakage in model loading or lighting. Always manually test the `ModelViewerApp` after an update.
4. **Peer Dependencies:** If you encounter peer dependency conflicts during `yarn install` (e.g., related to Storybook or Vite plugins), prefer resolving the underlying version conflict instead of adding install workarounds.

## Documentation Updates

- When adding an app or disk, update `docs/apps.md`, `docs/routing-and-seo.md`, and `docs/state-management.md` in the same change.
- Keep `src/utils/routing.ts` and `vite.config.mjs` `ROUTE_METADATA` aligned.
- Check relative links in `docs/README.md` and the root `README.md` after moves.

## Performance and Bundle-Size Review

The project uses aggressive manual chunking in Vite to keep initial load times fast, despite heavy dependencies like Three.js.

1. **Analyze Bundle:** You can use tools like `rollup-plugin-visualizer` (if installed) to generate a bundle map.
2. **Lazy Loading:** Ensure new built-in apps or large visual components (like custom cursors) are wrapped in `React.lazy()` so they don't bloat the main desktop entry chunk.
3. **3D Asset Size:** Keep `.glb` models compressed. Large models should ideally use Draco compression.
4. **Execution Bottlenecks:** Be mindful of instantiating expensive objects inside loops or frequent intervals. For example, always cache `Intl.DateTimeFormat` instances outside of React components or `setInterval` calls, as creating them on every tick causes significant CPU overhead.
5. **Array Lookups:** To optimize nested array lookups, replace `.includes()` or `.some()` inside `.reduce()` or `.filter()` methods with `.has()` lookups on `Set`s or `Map`s to change O(N*M) complexity to O(1).
6. **DOM Queries:** Avoid repeated DOM queries inside loops or pointer handlers. Batch `querySelectorAll` or walk `.firstElementChild`.
7. **SVG pipeline:** After adding icons, run `yarn optimize:svg`. Do not commit Playwright `playwright-report/` or `test-results/`.
8. **Cursor data URIs:** Optimized SVGs with `#` fills must stay percent-encoded in CSS (`svgToDataUri`).

## Dead Code and Asset Cleanup

Over time, icons or models may become unused.

- **Asset Cleanup:** Before deleting an image from `public/`, perform a global text search across the repository. Remember that assets are often referenced by string paths in Zustand stores, not by static imports.
- **Dead Code Cleanup:** Trust the TypeScript compiler. If a component is no longer exported or used, remove it to reduce clutter.

## Accessibility Review

The desktop is a custom OS chrome, but a few rules are required:

- Keep a single visible `<main>` landmark (Macintosh desktop). SEO fallback belongs in `<noscript>`, not a hidden main inside `#root`.
- Do not set `user-scalable=no` / `maximum-scale=1` on the viewport. Pinch is blocked in JS; browser zoom must stay available.
- Honor `prefers-reduced-motion` on the Hello boot.
- Name buttons and Finder items; keep Balloon Help optional, not the only label.
- Topbar menus should stay keyboard-reachable where the control is a real button.
