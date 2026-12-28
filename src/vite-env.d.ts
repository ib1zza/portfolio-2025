/// <reference types="vite/client" />
/// <reference types="vite-plugin-svgr/client" />

interface ImportMetaEnv {
  readonly VITE_SITE_URL?: string;
  readonly VITE_WORK_INDEX_URL?: string;
  /** When "true", enables OrbitControls + CRT align panel in the exit scene. */
  readonly VITE_EXIT_SCENE_DEBUG?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
