import { renderHook, act } from '@testing-library/react';
import type { MouseEvent as ReactMouseEvent } from 'react';
import { describe, expect, test, vi, beforeEach } from 'vitest';

import { useWindowFitToContent } from './useWindowFitToContent';

describe('useWindowFitToContent', () => {
  beforeEach(() => {
    window.innerWidth = 1024;
    window.innerHeight = 768;
  });

  test('adds bottom offset matching top offset to prevent bottom content from being cut off', () => {
    const updateWindowBounds = vi.fn();
    const setWindowDimensions = vi.fn();

    const container = document.createElement('div');
    Object.defineProperty(container, 'clientWidth', { value: 300 });
    Object.defineProperty(container, 'clientHeight', { value: 200 });
    container.getBoundingClientRect = () => ({
      top: 100,
      bottom: 300,
      left: 100,
      right: 400,
      width: 300,
      height: 200,
      x: 100,
      y: 100,
      toJSON: () => ({}),
    });

    const folderContent = document.createElement('div');
    folderContent.style.display = 'contents';

    const item = document.createElement('div');
    // Top offset = 14px relative to container (100 + 14 = 114)
    // Height = 130px, so bottom = 244px (relative bottom = 144px)
    item.getBoundingClientRect = () => ({
      top: 114,
      bottom: 244,
      left: 116,
      right: 186,
      width: 70,
      height: 130,
      x: 116,
      y: 114,
      toJSON: () => ({}),
    });
    folderContent.appendChild(item);
    container.appendChild(folderContent);

    const contentRef = { current: container };

    const { result } = renderHook(() =>
      useWindowFitToContent({
        contentRef,
        id: 'test-win',
        position: { x: 100, y: 100 },
        size: { width: 350, height: 250 },
        setWindowDimensions,
        updateWindowBounds,
      })
    );

    act(() => {
      const mockEvent = { stopPropagation: vi.fn() } as unknown as ReactMouseEvent;
      result.current.handleZoomToFit(mockEvent);
    });

    expect(updateWindowBounds).toHaveBeenCalled();
    const callArgs = updateWindowBounds.mock.calls[0][1];
    // maxY was 144 (244 - 100).
    // topOffset was 14 (114 - 100).
    // contentHeight = maxY + topOffset = 144 + 14 = 158.
    // chromeHeight = size.height - clientHeight = 250 - 200 = 50.
    // nextHeight = contentHeight + chromeHeight = 158 + 50 = 208.
    expect(callArgs.size.height).toBe(208);
  });

  test('resets scrollTop and scrollLeft to 0 when zooming to fit', () => {
    const updateWindowBounds = vi.fn();
    const setWindowDimensions = vi.fn();

    const container = document.createElement('div');
    container.scrollTop = 50;
    container.scrollLeft = 30;
    Object.defineProperty(container, 'clientWidth', { value: 300 });
    Object.defineProperty(container, 'clientHeight', { value: 200 });

    const contentRef = { current: container };

    const { result } = renderHook(() =>
      useWindowFitToContent({
        contentRef,
        id: 'test-win',
        position: { x: 100, y: 100 },
        size: { width: 350, height: 250 },
        setWindowDimensions,
        updateWindowBounds,
      })
    );

    act(() => {
      const mockEvent = { stopPropagation: vi.fn() } as unknown as ReactMouseEvent;
      result.current.handleZoomToFit(mockEvent);
    });

    expect(container.scrollTop).toBe(0);
    expect(container.scrollLeft).toBe(0);
  });
});
