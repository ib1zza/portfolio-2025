import { describe, it, expect } from 'vitest';
import {
  getDesktopStartY,
  DESKTOP_LARGE_SCREEN_WIDTH,
  DESKTOP_LAPTOP_SCREEN_WIDTH,
  DESKTOP_START_Y_LARGE,
  DESKTOP_START_Y_LAPTOP,
} from './layout';

describe('layout - getDesktopStartY', () => {
  it('returns large startY on 1920+ screens', () => {
    expect(getDesktopStartY(1920)).toBe(DESKTOP_START_Y_LARGE);
    expect(getDesktopStartY(2560)).toBe(DESKTOP_START_Y_LARGE);
    expect(getDesktopStartY(3840)).toBe(DESKTOP_START_Y_LARGE);
  });

  it('returns laptop startY on laptop screens <= 1440', () => {
    expect(getDesktopStartY(1440)).toBe(DESKTOP_START_Y_LAPTOP);
    expect(getDesktopStartY(1366)).toBe(DESKTOP_START_Y_LAPTOP);
    expect(getDesktopStartY(1280)).toBe(DESKTOP_START_Y_LAPTOP);
    expect(getDesktopStartY(1024)).toBe(DESKTOP_START_Y_LAPTOP);
    expect(DESKTOP_START_Y_LAPTOP).toBeLessThan(DESKTOP_START_Y_LARGE);
  });

  it('smoothly interpolates between laptop and large screen widths', () => {
    const midWidth = Math.round((DESKTOP_LAPTOP_SCREEN_WIDTH + DESKTOP_LARGE_SCREEN_WIDTH) / 2); // 1680
    const startYAtMid = getDesktopStartY(midWidth);
    expect(startYAtMid).toBeGreaterThan(DESKTOP_START_Y_LAPTOP);
    expect(startYAtMid).toBeLessThan(DESKTOP_START_Y_LARGE);
    const expectedMid = Math.round(
      DESKTOP_START_Y_LAPTOP +
        0.5 * (DESKTOP_START_Y_LARGE - DESKTOP_START_Y_LAPTOP),
    );
    expect(startYAtMid).toBe(expectedMid);
  });
});
