import { render, screen, act } from '@testing-library/react';
import { expect, test, describe, vi, beforeEach, afterEach } from 'vitest';

Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: vi.fn().mockReturnValue({ matches: false }),
});

vi.mock('motion/react', () => ({
  motion: {
    div: ({ children, className, style }: React.ComponentProps<'div'>) => (
      <div className={className} style={style}>{children}</div>
    ),
  },
}));

const mockOpenWindow = vi.fn();
const mockCloseWindow = vi.fn();
const mockFocusWindow = vi.fn();
const storeState: Record<string, unknown> = {
  windows: {},
  windowIds: [],
  focusedWindowId: undefined,
  windowHistory: {},
  openFileIds: {},
  openWindow: mockOpenWindow,
  closeWindow: mockCloseWindow,
  focusWindow: mockFocusWindow,
  closeAllWindows: vi.fn(),
  resetWindows: vi.fn(),
};

function makeStoreMock() {
  const hook = (selector: (state: Record<string, unknown>) => unknown) =>
    selector(storeState);
  hook.getState = () => storeState;
  return hook;
}

vi.mock('../../store/useWindowManager', () => ({
  useWindowManager: makeStoreMock(),
}));

vi.mock('../../constants/windowLayout', () => ({
  getDefaultWindowPosition: () => ({ x: 50, y: 50 }),
  getCascadedWindowPosition: (reference?: { x: number; y: number } | null) =>
    reference ? { x: reference.x + 20, y: reference.y + 20 } : { x: 50, y: 50 },
  getDefaultWindowSize: () => ({ width: 600, height: 400 }),
  getWindowOpenStartWidth: () => 40,
  getWindowTargetBounds: (pos: { x: number; y: number }, size: { width: number; height: number }) => ({
    x: pos.x,
    y: pos.y,
    width: size.width,
    height: size.height,
  }),
  getTopbarHeight: () => 30,
  getAppWindowSize: () => ({ width: 800, height: 600 }),
  getWindowMinSize: () => ({ width: 200, height: 100 }),
}));

const mockStartCursorOverride = vi.fn(() => vi.fn());

vi.mock('../../contexts/cursor', () => ({
  CursorContext: { Provider: ({ children }: { children: React.ReactNode }) => children },
  useCursor: () => ({
    cursor: 'default',
    startCursorOverride: mockStartCursorOverride,
    setCursor: vi.fn(),
    resetCursor: vi.fn(),
  }),
}));

import { WindowOpenAnimationProvider } from './WindowOpenAnimation';
import { useWindowOpenAnimation } from './WindowOpenAnimationContext';

function TestConsumer() {
  const { openWindowAnimated } = useWindowOpenAnimation();
  return (
    <button
      data-testid="open-btn"
      onClick={() =>
        openWindowAnimated({
          id: 'test-win',
          title: 'Test',
          sourceRect: new DOMRect(0, 0, 100, 100),
        })
      }
    >
      Open Window
    </button>
  );
}

function TestCloseConsumer() {
  const { closeWindowAnimated } = useWindowOpenAnimation();
  return (
    <button data-testid="close-btn" onClick={() => closeWindowAnimated('test-win')}>
      Close Window
    </button>
  );
}

describe('WindowOpenAnimationProvider', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers();
    storeState.windows = {};
    storeState.windowIds = [];
    storeState.focusedWindowId = undefined;
    storeState.windowHistory = {};
    storeState.openFileIds = {};
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  test('renders children', () => {
    render(
      <WindowOpenAnimationProvider>
        <div data-testid="child">Child</div>
      </WindowOpenAnimationProvider>,
    );
    expect(screen.getByTestId('child')).toBeInTheDocument();
  });

  test('provides context to consumers', () => {
    render(
      <WindowOpenAnimationProvider>
        <TestConsumer />
      </WindowOpenAnimationProvider>,
    );
    expect(screen.getByTestId('open-btn')).toBeInTheDocument();
  });

  test('openWindowAnimated creates animation and opens window after timeout', async () => {
    render(
      <WindowOpenAnimationProvider>
        <TestConsumer />
      </WindowOpenAnimationProvider>,
    );

    const btn = screen.getByTestId('open-btn');
    await act(async () => {
      btn.click();
    });

    expect(mockStartCursorOverride).toHaveBeenCalledWith('watch');

    await act(async () => {
      vi.runAllTimers();
    });

    expect(mockOpenWindow).toHaveBeenCalledWith(
      'test-win',
      'Test',
      null,
      { x: 50, y: 50 },
      { width: 600, height: 400 },
      undefined,
      undefined,
    );
  });

  test('cancelling an opening clears its outline and cursor without a late window', () => {
    function Cancel() {
      const { cancelPendingOpens } = useWindowOpenAnimation();
      return <button onClick={cancelPendingOpens}>Cancel</button>;
    }
    const { container } = render(
      <WindowOpenAnimationProvider>
        <TestConsumer />
        <Cancel />
      </WindowOpenAnimationProvider>,
    );
    act(() => screen.getByTestId('open-btn').click());
    const release = mockStartCursorOverride.mock.results[0].value;
    expect(container.querySelector('div')).toBeInTheDocument();
    act(() => screen.getByText('Cancel').click());
    expect(container.querySelector('div')).toBeNull();
    expect(release).toHaveBeenCalledOnce();
    act(() => vi.runAllTimers());
    expect(mockOpenWindow).not.toHaveBeenCalled();
    act(() => screen.getByTestId('open-btn').click());
    act(() => vi.runAllTimers());
    expect(mockOpenWindow).toHaveBeenCalledOnce();
    expect(mockOpenWindow.mock.calls[0][3]).toEqual({ x: 50, y: 50 });
  });

  test('Back cancels opening a door without interrupting the restored window', () => {
    const { container } = render(
      <WindowOpenAnimationProvider>
        <TestConsumer />
      </WindowOpenAnimationProvider>,
    );
    act(() => screen.getByTestId('open-btn').click());
    const release = mockStartCursorOverride.mock.results[0].value;
    act(() => {
      window.dispatchEvent(new PopStateEvent('popstate'));
      vi.runAllTimers();
    });
    expect(mockOpenWindow).not.toHaveBeenCalled();
    expect(mockCloseWindow).not.toHaveBeenCalled();
    expect(release).toHaveBeenCalledOnce();
    expect(container.querySelector('div')).toBeNull();
  });

  test('reduced motion opens and closes immediately with no cursor or outline', () => {
    const media = vi.mocked(window.matchMedia);
    media.mockReturnValueOnce({ matches: true } as MediaQueryList);
    const { container } = render(
      <WindowOpenAnimationProvider>
        <TestConsumer />
        <TestCloseConsumer />
      </WindowOpenAnimationProvider>,
    );
    act(() => screen.getByTestId('open-btn').click());
    expect(mockOpenWindow).toHaveBeenCalledOnce();
    expect(mockStartCursorOverride).not.toHaveBeenCalled();
    expect(container.querySelector('div')).toBeNull();
    storeState.windows = { 'test-win': { id: 'test-win' } };
    media.mockReturnValueOnce({ matches: true } as MediaQueryList);
    act(() => screen.getByTestId('close-btn').click());
    expect(mockCloseWindow).toHaveBeenCalledWith('test-win');
    expect(container.querySelector('div')).toBeNull();
  });

  test('closeWindowAnimated is callable', async () => {
    storeState.windows = {
      'test-win': {
        id: 'test-win',
        fileId: 'file-1',
        position: { x: 0, y: 0 },
        size: { width: 200, height: 200 },
        title: 'Test',
        zIndex: 1,
        resizable: true,
        windowVariant: 'default',
      },
    };

    render(
      <WindowOpenAnimationProvider>
        <TestCloseConsumer />
      </WindowOpenAnimationProvider>,
    );

    const btn = screen.getByTestId('close-btn');
    await act(async () => {
      btn.click();
    });

    expect(mockCloseWindow).toHaveBeenCalledWith('test-win');
  });

  test('openWindowAnimated uses window history when available', async () => {
    storeState.windowHistory = {
      'test-win': { position: { x: 200, y: 300 }, size: { width: 500, height: 400 } },
    };

    render(
      <WindowOpenAnimationProvider>
        <TestConsumer />
      </WindowOpenAnimationProvider>,
    );

    const btn = screen.getByTestId('open-btn');
    await act(async () => {
      btn.click();
    });

    await act(async () => {
      vi.runAllTimers();
    });

    expect(mockOpenWindow).toHaveBeenCalledWith(
      'test-win',
      'Test',
      null,
      { x: 200, y: 300 },
      { width: 500, height: 400 },
      undefined,
      undefined,
    );
  });

  test('openWindowAnimated cascades a second window down and right', async () => {
    storeState.windows = {
      'folder-a': {
        id: 'folder-a',
        title: 'Folder A',
        position: { x: 50, y: 50 },
        size: { width: 400, height: 300 },
        zIndex: 1,
      },
    };
    storeState.windowIds = ['folder-a'];

    function SecondConsumer() {
      const { openWindowAnimated } = useWindowOpenAnimation();
      return (
        <button
          data-testid="open-second"
          onClick={() =>
            openWindowAnimated({
              id: 'folder-b',
              title: 'Folder B',
            })
          }
        >
          Open Second
        </button>
      );
    }

    render(
      <WindowOpenAnimationProvider>
        <SecondConsumer />
      </WindowOpenAnimationProvider>,
    );

    await act(async () => {
      screen.getByTestId('open-second').click();
    });
    await act(async () => {
      vi.runAllTimers();
    });

    expect(mockOpenWindow).toHaveBeenCalledWith(
      'folder-b',
      'Folder B',
      null,
      { x: 70, y: 70 },
      { width: 600, height: 400 },
      undefined,
      undefined,
    );
  });

  test('openWindowAnimated focuses an already-open window without animating', async () => {
    storeState.windows = {
      'test-win': {
        id: 'test-win',
        title: 'Test',
        position: { x: 50, y: 50 },
        size: { width: 600, height: 400 },
        zIndex: 1,
      },
    };
    storeState.openFileIds = { 'test-win': true };

    render(
      <WindowOpenAnimationProvider>
        <TestConsumer />
      </WindowOpenAnimationProvider>,
    );

    const btn = screen.getByTestId('open-btn');
    await act(async () => {
      btn.click();
    });

    expect(mockFocusWindow).toHaveBeenCalledWith('test-win');
    expect(mockStartCursorOverride).not.toHaveBeenCalled();
    expect(mockOpenWindow).not.toHaveBeenCalled();
  });
});
