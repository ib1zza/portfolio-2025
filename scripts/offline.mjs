import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";

const snapshots = [
  ["projects/3d-outlet/fullsize.webp", "projects/3d-outlet/index.webp"],
  ["projects/silkworm/fullsize.webp", "projects/silkworm/catalog.webp"],
  ["projects/simplex/simplex-fullsize.webp", "projects/simplex/home.webp"],
];

// Project URLs are immutable on Vercel. Version the request itself, including the HTTP cache key.
export const snapshotUrls = Object.fromEntries(
  snapshots.map(([file]) => {
    const bytes = readFileSync(new URL(`../public/${file}`, import.meta.url));
    const revision = createHash("sha256").update(bytes).digest("hex").slice(0, 16);
    return [`/${file}`, `/${file}?v=${revision}`];
  }),
);

const offlinePage = "index.html?offline";

/** @type {import("workbox-build").RuntimeCaching[]} */
const snapshotRoutes = snapshots.map(([file, preview]) => {
  const url = snapshotUrls[`/${file}`].replace(/[.?]/g, "\\$&");
  return {
    urlPattern: new RegExp(`${url}(?:&offline)?$`),
    handler: "CacheFirst",
    options: {
      cacheName: "macweb-snapshots",
      expiration: { maxEntries: snapshots.length },
      precacheFallback: { fallbackURL: preview },
      plugins: [
        {
          cacheKeyWillBeUsed: async ({ request }) => request.url.replace(/&offline$/, ""),
          fetchDidSucceed: async ({ response }) => {
            const mime = response.headers.get("content-type");
            if (response.status !== 200 || !mime?.startsWith("image/webp")) {
              throw new Error("Missing MacWeb snapshot");
            }
            return response;
          },
        },
      ],
    },
  };
});

/** @type {Partial<import("workbox-build").GenerateSWOptions>} */
export const workbox = {
  globPatterns: [
    "index.html",
    "registerSW.js",
    "apple-touch-icon*.png",
    "fonts/*.woff2",
    "icons/**/*.svg",
    "cursors/*.svg",
    "assets/**/*.{js,css,woff2,svg,png,webp,ico}",
    "projects/**/*.webp",
  ],
  globIgnores: snapshots.map(([file]) => file),
  // Keep the shell out of Workbox's cache-first matches for / and /index.html.
  navigateFallback: null,
  manifestTransforms: [
    (entries) => ({
      manifest: entries.map((entry) =>
        entry.url === "index.html" ? { ...entry, url: offlinePage } : entry,
      ),
    }),
  ],
  clientsClaim: true,
  skipWaiting: false,
  runtimeCaching: [
    {
      urlPattern: ({ request, sameOrigin }) => sameOrigin && request.mode === "navigate",
      handler: "NetworkOnly",
      options: { precacheFallback: { fallbackURL: offlinePage } },
    },
    ...snapshotRoutes,
    {
      urlPattern: /\/models\/.*\.glb$/i,
      handler: "CacheFirst",
      options: {
        cacheName: "exit-scene-models",
        expiration: {
          maxEntries: 4,
          maxAgeSeconds: 60 * 60 * 24 * 30,
        },
      },
    },
  ],
};
