import { describe, it, expect } from 'vitest';
import { Z_INDEX } from './zIndex';

describe('Z_INDEX', () => {
  it('has correct windowFocused value', () => {
    expect(Z_INDEX.windowFocused).toBe(100);
  });

  it('has correct windowProxy value', () => {
    expect(Z_INDEX.windowProxy).toBe(101);
  });

  it('has correct finderDragging value', () => {
    expect(Z_INDEX.finderDragging).toBe(110);
  });

  it('has overlay layers above windows', () => {
    expect(Z_INDEX.balloonHelp).toBe(150);
    expect(Z_INDEX.systemDialog).toBe(10020);
    expect(Z_INDEX.shutDownScreen).toBe(10030);
  });

  it('contains only expected keys', () => {
    expect(Object.keys(Z_INDEX)).toEqual([
      "windowFocused",
      "windowProxy",
      "finderDragging",
      "balloonHelp",
      "systemDialog",
      "shutDownScreen",
    ]);
  });
});
