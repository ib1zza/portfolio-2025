import { afterEach, describe, expect, it, vi } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { studioApps } from "../store/fileSystem/studioApps";
import { useFileSystem } from "../store/useFileSystem";
import { appPath, withoutBase } from "./appPath";
import {
  getFileSystemItemIdFromPath,
  getItemPathFromId,
  isExitSceneTestPath,
  openFinderView,
} from "./routing";

describe("Routing Utilities", () => {
  describe.each(["/", "/portfolio-2025/", "/pages/mac/"])("deployment at %s", (base) => {
    afterEach(() => {
      vi.unstubAllEnvs();
      vi.restoreAllMocks();
      history.replaceState(null, "", "/");
    });

    it("resolves app IDs, root, and the scene path inside the mount point", () => {
      vi.stubEnv("BASE_URL", base);
      expect(appPath()).toBe(base);
      expect(getFileSystemItemIdFromPath(base)).toBeNull();
      expect(getFileSystemItemIdFromPath(base + "About/")).toBe("about");
      expect(getFileSystemItemIdFromPath(base + "print-lab")).toBe("printLab");
      expect(getFileSystemItemIdFromPath("print-lab")).toBe("printLab");
      expect(isExitSceneTestPath(base + "3d/")).toBe(true);
      expect(withoutBase(base.slice(0, -1) + "-other/about")).toBe(base.slice(0, -1) + "-other/about");
    });

    it("keeps the query and adds the base once for both Finder and shared URLs", () => {
      vi.stubEnv("BASE_URL", base);
      const push = vi.spyOn(history, "pushState");
      openFinderView("/badge?name=A%2BB");
      openFinderView(base + "badge?name=A%2BB");
      expect(push).toHaveBeenCalledTimes(1);
      expect(location.pathname + location.search).toBe(base + "badge?name=A%2BB");
      expect(getFileSystemItemIdFromPath(location.pathname)).toBe("badgeShare");
    });
  });

  describe("getFileSystemItemIdFromPath", () => {
    it("should resolve exact mappings", () => {
      expect(getFileSystemItemIdFromPath("/applications")).toBe("applications");
      expect(getFileSystemItemIdFromPath("/icon-painter")).toBe("iconPainter");
      expect(getFileSystemItemIdFromPath("/assistant")).toBe("portfolioAssistant");
      expect(getFileSystemItemIdFromPath("/terminal")).toBe("terminal");
      expect(getFileSystemItemIdFromPath("/credits")).toBe("credits");
      expect(getFileSystemItemIdFromPath("/chooser")).toBe("chooser");
      expect(getFileSystemItemIdFromPath("/puzzle")).toBe("puzzle");
      expect(getFileSystemItemIdFromPath("/scrapbook")).toBe("scrapbook");
      expect(getFileSystemItemIdFromPath("/sound")).toBe("sound");
      expect(getFileSystemItemIdFromPath("/mikhail-cv")).toBe("mikhailCv");
      expect(getFileSystemItemIdFromPath("/macweb")).toBe("macWeb");
      expect(getFileSystemItemIdFromPath("/resedit")).toBe("resEdit");
      expect(getFileSystemItemIdFromPath("/3d-outlet-hd")).toBe("outletHd");
      expect(getFileSystemItemIdFromPath("/grokhotov-hd")).toBe("grokhotovHd");
      expect(getFileSystemItemIdFromPath("/apex-hd")).toBe("apexHd");
      expect(getFileSystemItemIdFromPath("/system-folder")).toBe("systemFolder");
    });

    it("should handle slashes and casing", () => {
      expect(getFileSystemItemIdFromPath("projects/")).toBe("projects");
      expect(getFileSystemItemIdFromPath("About")).toBe("about");
      expect(getFileSystemItemIdFromPath("/education/")).toBe("education");
    });

    it("should fallback to exact ID match case-insensitively", () => {
      // test exact ID fallback
      expect(getFileSystemItemIdFromPath("/aboutReadme")).toBe("aboutReadme");
      expect(getFileSystemItemIdFromPath("/ABOUTREADME")).toBe("aboutReadme");
    });

    it("should fallback to fuzzy path normalization match", () => {
      // test normalization (e.g. project-section-1 matching project-section-1 ID)
      expect(getFileSystemItemIdFromPath("/about-readme")).toBe("aboutReadme");
    });

    it("should return null for unrecognized paths", () => {
      expect(getFileSystemItemIdFromPath("/")).toBeNull();
      expect(getFileSystemItemIdFromPath("/unknown-random-path")).toBeNull();
    });
  });

  describe("getItemPathFromId", () => {
    it("should resolve mapping path from ID", () => {
      expect(getItemPathFromId("projects")).toBe("projects");
      expect(getItemPathFromId("iconPainter")).toBe("icon-painter");
      expect(getItemPathFromId("portfolioAssistant")).toBe("assistant");
      expect(getItemPathFromId("terminal")).toBe("terminal");
      expect(getItemPathFromId("credits")).toBe("credits");
      expect(getItemPathFromId("chooser")).toBe("chooser");
      expect(getItemPathFromId("puzzle")).toBe("puzzle");
      expect(getItemPathFromId("scrapbook")).toBe("scrapbook");
      expect(getItemPathFromId("sound")).toBe("sound");
      expect(getItemPathFromId("mikhailCv")).toBe("mikhail-cv");
      expect(getItemPathFromId("macWeb")).toBe("macweb");
      expect(getItemPathFromId("resEdit")).toBe("resedit");
      expect(getItemPathFromId("outletHd")).toBe("3d-outlet-hd");
      expect(getItemPathFromId("grokhotovHd")).toBe("grokhotov-hd");
      expect(getItemPathFromId("apexHd")).toBe("apex-hd");
      expect(getItemPathFromId("systemFolder")).toBe("system-folder");
    });

    it("should default to lowercase ID if no mapping exists", () => {
      expect(getItemPathFromId("aboutReadme")).toBe("aboutreadme");
    });
  });

  describe("Macintosh window routes", () => {
    it.each([["/badge", "badgeShare"], ["/test", "hapticsTester"], ["/badge-generator", "badgeGenerator"]])(
      "opens %s in its own Finder window", (path, id) => {
        expect(getFileSystemItemIdFromPath(path + "/")).toBe(id);
        expect(getItemPathFromId(id)).toBe(path.slice(1));
        expect(useFileSystem.getState().items[id].type).toBe("app");
      },
    );

    it("opens Finder Heights on the desktop", () => {
      const { items } = useFileSystem.getState();
      expect(items.applications.type === "folder" && items.applications.children).toContain("finderHeights");
      expect(items.finderHeights).toMatchObject({ type: "app", app: "finder-heights", parentId: "applications" });
      expect(getFileSystemItemIdFromPath("/finder-heights/")).toBe("finderHeights");
      expect(getItemPathFromId("finderHeights")).toBe("finder-heights");
    });

    it.each(studioApps)("launches $name from Applications and its canonical URL", (app) => {
      const { items } = useFileSystem.getState();
      expect(items.applications.type === "folder" && items.applications.children).toContain(app.id);
      expect(items[app.id]).toMatchObject({ ...app, type: "app", parentId: "applications" });
      expect(getItemPathFromId(app.id)).toBe(app.app);
      for (const path of ["/" + app.app, "/" + app.app + "/", "/" + app.id, "/" + app.app.toUpperCase()]) {
        expect(getFileSystemItemIdFromPath(path)).toBe(app.id);
      }
    });

  });

  describe("Sitemap and Meta Integrity Check", () => {
    it("should have matching routes in routing.ts and vite.config.mjs", () => {
      const configPath = path.resolve(__dirname, "../../vite.config.mjs");
      const configContent = fs.readFileSync(configPath, "utf-8");

      // Extract the ROUTE_METADATA block
      const metadataBlock = configContent.match(/const\s+ROUTE_METADATA[^=]*=\s*\{([\s\S]*?)\n\s*\};/);
      expect(metadataBlock).not.toBeNull();

      if (metadataBlock) {
        // Extract all keys from ROUTE_METADATA (only top-level route keys followed by an object opening brace)
        const keyRegex = /(?:\s*([a-zA-Z0-9_-]+)|"([a-zA-Z0-9_-]+)")\s*:\s*\{/g;
        const configRoutes: string[] = [];
        let match;
        while ((match = keyRegex.exec(metadataBlock[1])) !== null) {
          const key = match[1] || match[2];
          if (key && key !== "") {
            configRoutes.push(key);
          }
        }

        // Extract mapped routes in routing.ts by reading its code
        const routingPath = path.resolve(__dirname, "./routing.ts");
        const routingContent = fs.readFileSync(routingPath, "utf-8");
        const mappingBlock = routingContent.match(/const\s+PATH_TO_ITEM_ID[^=]*=\s*\{([\s\S]*?)\n\s*\};/);
        expect(mappingBlock).not.toBeNull();

        const routingRoutes: string[] = [];
        if (mappingBlock) {
          const routeMatchRegex = /(?:\s*([a-zA-Z0-9_-]+)|"([a-zA-Z0-9_-]+)")\s*:/g;
          let rMatch;
          while ((rMatch = routeMatchRegex.exec(mappingBlock[1])) !== null) {
            const key = rMatch[1] || rMatch[2];
            if (key) {
              routingRoutes.push(key);
            }
          }
        }

        // Trash and the haptic control tester are not indexed.
        const routingForSEO = routingRoutes.filter((r) => r !== "trash" && r !== "test");
        const configForRouting = configRoutes;

        // Verify that routing paths map 1-to-1 to SEO configuration
        expect(routingForSEO.sort()).toEqual(configForRouting.sort());
      }
    });
  });
});
