import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { expect, test, describe, vi, beforeEach, afterEach } from 'vitest';

vi.mock('../../utils/assets', () => ({
  getAssetPath: (path: string) => `/base/${path}`,
}));

vi.mock('../DitherStudio/ditherCanvas', () => ({
  drawDitheredImage: vi.fn(),
}));

import { PHOTO_DITHER_CATALOG, resetPhotoDitherOverridesForTests } from '../../features/dither/photoDitherSettings';
import { ImageViewer } from './ImageViewer';

class MockImage {
  onload: (() => void) | null = null;
  onerror: (() => void) | null = null;
  naturalWidth = 10;
  naturalHeight = 8;

  set src(_value: string) {
    this.onload?.();
  }
}

describe('ImageViewer', () => {
  const writeText = vi.fn().mockResolvedValue(undefined);

  beforeEach(() => {
    vi.clearAllMocks();
    resetPhotoDitherOverridesForTests();
    vi.stubGlobal('Image', MockImage);
    Object.defineProperty(window, 'matchMedia', {
      writable: true,
      value: vi.fn().mockReturnValue({ matches: false }),
    });
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText },
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  test('shows loading state when no fileUrl', () => {
    render(<ImageViewer windowId="test" />);
    expect(screen.getByText('Loading...')).toBeInTheDocument();
  });

  test('shows per-photo dither presets under the file name', () => {
    render(<ImageViewer windowId="test" fileUrl="media/photo/paul.jpg" />);

    expect(screen.getByText('paul.jpg')).toBeInTheDocument();
    expect(
      screen.getByText('bayer · threshold 140 · contrast 19 · 256 px'),
    ).toBeInTheDocument();
    expect(PHOTO_DITHER_CATALOG['media/photo/paul.jpg'].mode).toBe('bayer');
  });

  test('copies a catalog snippet for the current photo settings', async () => {
    render(<ImageViewer windowId="test" fileUrl="media/photo/8.png" />);

    fireEvent.click(screen.getByText('copy settings'));

    await waitFor(() => {
      expect(writeText).toHaveBeenCalledWith(
        expect.stringContaining('"media/photo/8.png"'),
      );
    });
    expect(writeText).toHaveBeenCalledWith(
      expect.stringContaining('mode: "bayer"'),
    );
    expect(screen.getByText('copied')).toBeInTheDocument();
  });
});
