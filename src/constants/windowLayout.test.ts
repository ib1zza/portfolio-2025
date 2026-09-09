import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

vi.mock('../utils/uiScale', () => ({
  scaleUiValue: (v: number) => v * 2,
  scaleUiSize: (s: { width: number; height: number }) => ({
    width: s.width * 2,
    height: s.height * 2,
  }),
}));

import {
  getTopbarHeight,
  getWindowTitlebarHeight,
  getDefaultWindowPosition,
  getCascadedWindowPosition,
  getWindowCascadeOffset,
  getDefaultWindowSize,
  getWindowMinSize,
  getWindowResizeHandleSize,
  getWindowTitlebarButtonSafeArea,
  getWindowOpenStartWidth,
  getAppWindowSize,
  getVideoPlayerWindowSize,
  getDocumentNoteWindowSize,
  getWelcomeWindowSize,
  isMobileWindowMode,
  getProjectModelWindowSize,
  getMobileWindowBounds,
  getWindowTargetBounds,
  fitWindowToViewport,
  getWindowViewportPadding,
  type WindowAppId,
} from './windowLayout';

describe('windowLayout', () => {
  beforeEach(() => {
    vi.stubGlobal('window', {
      matchMedia: vi.fn(),
      innerWidth: 1024,
      innerHeight: 768,
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('getTopbarHeight returns scaled value', () => {
    expect(getTopbarHeight()).toBe(42);
  });

  it('getWindowTitlebarHeight returns scaled value', () => {
    expect(getWindowTitlebarHeight()).toBe(34);
  });

  it('getDefaultWindowPosition returns scaled position', () => {
    expect(getDefaultWindowPosition()).toEqual({ x: 400, y: 200 });
  });

  it('getCascadedWindowPosition starts at the default when nothing is open', () => {
    expect(getCascadedWindowPosition()).toEqual({ x: 400, y: 200 });
  });

  it('getCascadedWindowPosition offsets down and right from the previous window', () => {
    const offset = getWindowCascadeOffset();
    expect(getCascadedWindowPosition({ x: 400, y: 200 })).toEqual({
      x: 400 + offset,
      y: 200 + offset,
    });
  });

  it('getCascadedWindowPosition wraps to the origin near the screen edge', () => {
    vi.stubGlobal('window', {
      matchMedia: vi.fn(),
      innerWidth: 500,
      innerHeight: 400,
    });

    expect(getCascadedWindowPosition({ x: 420, y: 320 })).toEqual({
      x: 400,
      y: 200,
    });
  });

  it('getDefaultWindowSize returns scaled size', () => {
    expect(getDefaultWindowSize()).toEqual({ width: 800, height: 600 });
  });

  it('getWindowMinSize returns scaled min size', () => {
    expect(getWindowMinSize()).toEqual({ width: 600, height: 264 });
  });

  it('getWindowResizeHandleSize returns scaled value', () => {
    expect(getWindowResizeHandleSize()).toBe(30);
  });

  it('getWindowTitlebarButtonSafeArea returns scaled value', () => {
    expect(getWindowTitlebarButtonSafeArea()).toBe(60);
  });

  it('getWindowOpenStartWidth returns scaled value', () => {
    expect(getWindowOpenStartWidth()).toBe(56);
  });

  it('getAppWindowSize returns scaled size for known app', () => {
    const size = getAppWindowSize('icon-painter');
    expect(size.width).toBe(1160);
    expect(size.height).toBe(760);
  });

  it('getAppWindowSize returns default app size for unknown app', () => {
    const size = getAppWindowSize('badge-generator' as WindowAppId);
    expect(size.width).toBeGreaterThan(0);
    expect(size.height).toBeGreaterThan(0);
  });

  it('getVideoPlayerWindowSize returns scaled size', () => {
    expect(getVideoPlayerWindowSize()).toEqual({ width: 1200, height: 900 });
  });

  it('getDocumentNoteWindowSize returns scaled size', () => {
    expect(getDocumentNoteWindowSize()).toEqual({ width: 720, height: 520 });
  });

  it('getWelcomeWindowSize returns scaled value with 510 height', () => {
    expect(getWelcomeWindowSize()).toEqual({ width: 880, height: 510 });
  });

  it('isMobileWindowMode returns false on desktop', () => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (window.matchMedia as any).mockReturnValue({ matches: false });
    expect(isMobileWindowMode()).toBe(false);
  });

  it('isMobileWindowMode returns true on mobile', () => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (window.matchMedia as any).mockReturnValue({ matches: true });
    expect(isMobileWindowMode()).toBe(true);
  });

  it('getProjectModelWindowSize caps width to window.innerWidth', () => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (window.matchMedia as any).mockReturnValue({ matches: false });
    const size = getProjectModelWindowSize();
    expect(size.width).toBe(Math.min(1800, window.innerWidth));
    expect(size.height).toBe(880);
  });

  it('getMobileWindowBounds reads bounds from probe element', () => {
    const bounds = getMobileWindowBounds();
    expect(bounds).toHaveProperty('x');
    expect(bounds).toHaveProperty('y');
    expect(bounds).toHaveProperty('width');
    expect(bounds).toHaveProperty('height');
  });

  it('getWindowTargetBounds returns mobile bounds in mobile mode', () => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (window.matchMedia as any).mockReturnValue({ matches: true });
    const bounds = getWindowTargetBounds(
      { x: 100, y: 100 },
      { width: 400, height: 300 },
    );
    expect(bounds).toHaveProperty('x');
    expect(bounds).toHaveProperty('width');
  });

  it('getWindowTargetBounds returns position+size on desktop', () => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (window.matchMedia as any).mockReturnValue({ matches: false });
    const bounds = getWindowTargetBounds(
      { x: 100, y: 100 },
      { width: 400, height: 300 },
    );
    expect(bounds).toEqual({ x: 100, y: 100, width: 400, height: 300 });
  });

  it('fitWindowToViewport shifts a window up and left to stay on screen', () => {
    const bounds = fitWindowToViewport(
      { x: 500, y: 400 },
      { width: 800, height: 500 },
    );

    expect(bounds.x).toBeLessThan(500);
    expect(bounds.y).toBeLessThan(400);
    expect(bounds.x + bounds.width).toBeLessThanOrEqual(1024);
    expect(bounds.y + bounds.height).toBeLessThanOrEqual(768);
  });

  it('fitWindowToViewport shrinks a window that is larger than the viewport', () => {
    const bounds = fitWindowToViewport(
      { x: 400, y: 200 },
      { width: 1800, height: 880 },
    );

    expect(bounds.width).toBeLessThanOrEqual(1024);
    expect(bounds.height).toBeLessThanOrEqual(768);
    expect(bounds.x).toBeGreaterThanOrEqual(0);
    expect(bounds.y + bounds.height).toBeLessThanOrEqual(768);
  });

  it('getWindowViewportPadding returns scaled ui(10)', () => {
    expect(getWindowViewportPadding()).toBe(20);
  });

  it('fitWindowToViewport offsets window from screen edges when there is room', () => {
    const boundsTopLeft = fitWindowToViewport(
      { x: 0, y: 0 },
      { width: 400, height: 300 },
    );
    const padding = getWindowViewportPadding();
    const topbarHeight = getTopbarHeight();

    expect(boundsTopLeft.x).toBe(padding);
    expect(boundsTopLeft.y).toBe(topbarHeight + padding);

    const boundsBottomRight = fitWindowToViewport(
      { x: 2000, y: 2000 },
      { width: 600, height: 400 },
    );

    expect(boundsBottomRight.x + boundsBottomRight.width).toBe(1024 - padding);
    expect(boundsBottomRight.y + boundsBottomRight.height).toBe(768 - padding);
  });
});
