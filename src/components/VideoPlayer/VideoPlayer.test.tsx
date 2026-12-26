import { act, fireEvent, render, screen } from '@testing-library/react';
import { expect, test, describe, vi, beforeEach } from 'vitest';

Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: vi.fn().mockReturnValue({ matches: false }),
});

class ResizeObserverMock {
  observe = vi.fn();
  unobserve = vi.fn();
  disconnect = vi.fn();
}
vi.stubGlobal('ResizeObserver', ResizeObserverMock);

vi.mock('../../hooks/useThreeDither', () => ({
  useThreeDither: vi.fn(),
}));

vi.mock('../../utils/assets', () => ({
  getAssetPath: (path: string) => path,
}));

Object.defineProperty(HTMLMediaElement.prototype, 'load', {
  value: vi.fn(),
  writable: true,
});
Object.defineProperty(HTMLMediaElement.prototype, 'play', {
  value: vi.fn(() => Promise.resolve()),
  writable: true,
});
Object.defineProperty(HTMLMediaElement.prototype, 'pause', {
  value: vi.fn(),
  writable: true,
});

Object.defineProperty(window, 'URL', {
  value: { createObjectURL: vi.fn(() => 'blob:test'), revokeObjectURL: vi.fn() },
  writable: true,
  configurable: true,
});

import { useMenuStore } from '../../store/useMenuStore';
import { useWindowManager } from '../../store/useWindowManager';
import { VideoPlayer } from './VideoPlayer';

describe('VideoPlayer', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  test('Loop in Controls and the button change the same video without reloading it', () => {
    useWindowManager.setState({ focusedWindowId: 'test-win' });
    const { container, unmount } = render(<VideoPlayer windowId="test-win" fileUrl="/fixture.mp4" />);
    try {
      const video = container.querySelector('video')!;
      const calls = vi.mocked(HTMLMediaElement.prototype.load).mock.calls.length;
      const menuLoop = useMenuStore.getState().customTabs[0]?.submenu.find(item => item?.title === 'Loop');
      expect(video.loop).toBe(true);
      act(() => menuLoop?.action());
      expect(video.loop).toBe(false);
      const button = screen.getByRole('button', { name: 'Loop' });
      expect(button).toHaveAttribute('aria-pressed', 'false');
      fireEvent.click(button);
      expect(video.loop).toBe(true);
      expect(HTMLMediaElement.prototype.load).toHaveBeenCalledTimes(calls);
    } finally {
      unmount();
      useWindowManager.setState({ focusedWindowId: null });
    }
  });

  test('only the active loaded player owns Space outside controls and dialogs', () => {
    const player = (active: boolean) => (
      <VideoPlayer windowId="test-win" fileUrl="/fixture.mp4" isActive={active} />
    );
    const { rerender } = render(<VideoPlayer windowId="test-win" />);
    const play = vi.mocked(HTMLMediaElement.prototype.play);
    const space = { code: 'Space', cancelable: true };
    expect(fireEvent.keyDown(window, space)).toBe(true);
    rerender(player(false));
    expect(fireEvent.keyDown(window, space)).toBe(true);
    rerender(player(true));
    expect(fireEvent.keyDown(screen.getByText('Stop'), space)).toBe(true);
    expect(fireEvent.keyDown(window, { ...space, ctrlKey: true })).toBe(true);
    const dialog = document.createElement('div');
    dialog.setAttribute('aria-modal', 'true');
    document.body.append(dialog);
    expect(fireEvent.keyDown(window, space)).toBe(true);
    dialog.remove();
    expect(play).not.toHaveBeenCalled();
    expect(fireEvent.keyDown(window, space)).toBe(false);
    fireEvent.keyDown(window, { ...space, repeat: true });
    rerender(player(false));
    expect(fireEvent.keyDown(window, space)).toBe(true);
    expect(play).toHaveBeenCalledTimes(1);
  });

  test('renders without crashing', () => {
    render(<VideoPlayer windowId="test-win" />);
    expect(screen.getByText('Open')).toBeInTheDocument();
  });

  test('shows welcome overlay when not initialized', () => {
    render(<VideoPlayer windowId="test-win" />);
    expect(screen.getByText('Load an MP4 or WebM file to start')).toBeInTheDocument();
  });

  test('renders Open button in welcome overlay', () => {
    render(<VideoPlayer windowId="test-win" />);
    expect(screen.getByText('Open')).toBeInTheDocument();
  });

  test('renders canvas element', () => {
    const { container } = render(<VideoPlayer windowId="test-win" />);
    const canvas = container.querySelector('canvas');
    expect(canvas).toBeInTheDocument();
  });

  test('renders video element', () => {
    const { container } = render(<VideoPlayer windowId="test-win" />);
    const videos = container.querySelectorAll('video');
    expect(videos.length).toBeGreaterThanOrEqual(1);
  });

  test('renders hidden file input', () => {
    const { container } = render(<VideoPlayer windowId="test-win" />);
    const input = container.querySelector('input[type="file"]');
    expect(input).toBeInTheDocument();
  });

  test('does not show controls when not initialized', () => {
    render(<VideoPlayer windowId="test-win" />);
    expect(screen.queryByText('Play')).not.toBeInTheDocument();
    expect(screen.queryByText('Stop')).not.toBeInTheDocument();
    expect(screen.queryByText('Loop')).not.toBeInTheDocument();
    expect(screen.queryByText('Invert')).not.toBeInTheDocument();
    expect(screen.queryByText('Original')).not.toBeInTheDocument();
  });
});
