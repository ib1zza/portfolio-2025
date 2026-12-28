import { StrictMode } from 'react';
import { act, render, renderHook, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, test, describe, vi, beforeEach } from 'vitest';

Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: vi.fn().mockReturnValue({ matches: false }),
});

class IntersectionObserverMock {
  observe = vi.fn();
  unobserve = vi.fn();
  disconnect = vi.fn();
}
vi.stubGlobal('IntersectionObserver', IntersectionObserverMock);

const mockOpenWindowAnimated = vi.fn();

vi.mock('../WindowOpenAnimation', () => ({
  useWindowOpenAnimation: () => ({
    openWindowAnimated: mockOpenWindowAnimated,
    closeWindowAnimated: vi.fn(),
  }),
}));

const mockSetActive = vi.fn();

vi.mock('../../store/useFileSystem', () => ({
  useFileSystem: (selector: (state: Record<string, unknown>) => unknown) =>
    selector({
      setActive: mockSetActive,
      items: {},
      removeActive: vi.fn(),
      cleanUpChildren: vi.fn(),
      resetLayout: vi.fn(),
      upsertSavedIconItem: vi.fn(),
    }),
}));

import { ModelViewerApp } from './ModelViewerApp';
import { useModelPlate } from './useModelPlate';

describe('ModelViewerApp', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  test('a Relief Press link starts one terrain request in Strict Mode and aborts it on close', async () => {
    const url = location.href;
    const request = vi.spyOn(globalThis, 'fetch').mockImplementation((_, init) =>
      new Promise<Response>((_, reject) => {
        init?.signal?.addEventListener('abort', () => reject(init.signal?.reason), { once: true });
      }),
    );
    try {
      history.replaceState(null, '', '/model-viewer?terrain=mount-st-helens&width=140&lift=11');
      const hook = renderHook(() => useModelPlate('test-win', true), { wrapper: StrictMode });
      await act(async () => {});
      expect(request).toHaveBeenCalledTimes(1);
      const signal = request.mock.calls[0][1]?.signal;
      expect(signal?.aborted).toBe(false);
      hook.unmount();
      expect(signal?.aborted).toBe(true);
    } finally {
      request.mockRestore();
      history.replaceState(null, '', url);
    }
  });

  test('renders without crashing', () => {
    render(<ModelViewerApp isActive windowId="test-win" />);
    expect(screen.getByText('Project:')).toBeInTheDocument();
  });

  test('renders preset selector with project names', () => {
    render(<ModelViewerApp isActive windowId="test-win" />);
    expect(screen.getByText('Macintosh Portfolio')).toBeInTheDocument();
  });

  test('renders open readme button', () => {
    render(<ModelViewerApp isActive windowId="test-win" />);
    expect(screen.getByText('open readme')).toBeInTheDocument();
  });

  test('open readme calls openWindowAnimated', async () => {
    const user = userEvent.setup();
    render(<ModelViewerApp isActive windowId="test-win" />);

    await user.click(screen.getByText('open readme'));
    expect(mockOpenWindowAnimated).toHaveBeenCalled();
    expect(mockSetActive).toHaveBeenCalled();
  });
});
