import { render, screen, act, fireEvent } from '@testing-library/react';
import { expect, test, describe, vi, beforeEach, afterEach } from 'vitest';

Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: vi.fn().mockReturnValue({ matches: false }),
});

vi.mock('motion/react', () => ({
  motion: {
    div: ({ className, style, initial, animate, onAnimationComplete }: {
      className: string;
      style: React.CSSProperties;
      initial: DOMRect;
      animate: DOMRect;
      onAnimationComplete?: () => void;
    }) => (
      <div className={className} style={style} data-testid="outline"
        data-from={JSON.stringify(initial)} data-to={JSON.stringify(animate)}
        onClick={onAnimationComplete} />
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

function TestConsumer({ door }: { door?: () => DOMRect | null }) {
  const { openWindowAnimated } = useWindowOpenAnimation();
  return (
    <button
      data-testid="open-btn"
      onClick={() =>
        openWindowAnimated({
          id: 'test-win',
          title: 'Test',
          sourceRect: door ?? new DOMRect(0, 0, 100, 100),
          openerWindowId: door && 'city',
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

  test('the outline follows the door in desktop coordinates in both directions', () => {
    const door = vi.fn(() => new DOMRect(408, 244, 27, 55));
    render(
      <WindowOpenAnimationProvider>
        <main data-desktop />
        <TestConsumer door={door} />
        <TestCloseConsumer />
      </WindowOpenAnimationProvider>,
    );
    screen.getByRole('main').getBoundingClientRect = () => new DOMRect(200, 30, 800, 600);
    act(() => screen.getByTestId('open-btn').click());
    act(() => screen.getByTestId('open-btn').click());
    const outline = screen.getByTestId('outline');
    expect(JSON.parse(outline.dataset.from!)).toEqual({ x: 208, y: 214, width: 27, height: 55 });
    expect(JSON.parse(outline.dataset.to!)).toEqual({ x: 50, y: 50, width: 600, height: 400 });
    act(() => vi.runAllTimers());
    expect(mockOpenWindow).not.toHaveBeenCalled();
    fireEvent.click(outline);
    expect(mockOpenWindow).toHaveBeenCalledOnce();
    expect(mockOpenWindow.mock.calls[0][5]).toBe('city');
    expect(mockStartCursorOverride.mock.results[0].value).toHaveBeenCalledOnce();

    storeState.windows = { city: {}, 'test-win': {
      openerWindowId: 'city', position: { x: 55, y: 56 }, size: { width: 500, height: 300 },
    } };
    door.mockReturnValue(new DOMRect(240, 150, 41, 90));
    act(() => screen.getByTestId('close-btn').click());
    const returning = screen.getByTestId('outline');
    expect(JSON.parse(returning.dataset.from!)).toEqual({ x: 55, y: 56, width: 500, height: 300 });
    expect(JSON.parse(returning.dataset.to!)).toEqual({ x: 40, y: 120, width: 41, height: 90 });
    fireEvent.click(returning);
    expect(screen.queryByTestId('outline')).toBeNull();
  });

  test('entering an open app updates its opener, and a closed city is never measured', () => {
    const door = vi.fn(() => new DOMRect(400, 230, 27, 55));
    const app = { position: { x: 55, y: 56 }, size: { width: 500, height: 300 } };
    storeState.windows = { city: {}, 'test-win': app };
    render(
      <WindowOpenAnimationProvider>
        <TestConsumer door={door} />
        <TestCloseConsumer />
      </WindowOpenAnimationProvider>,
    );
    act(() => screen.getByTestId('open-btn').click());
    expect(mockFocusWindow).toHaveBeenCalledWith('test-win', 'city');
    expect(screen.queryByTestId('outline')).toBeNull();
    storeState.windows = { 'test-win': { ...app, openerWindowId: 'city' } };
    act(() => screen.getByTestId('close-btn').click());
    expect(door).not.toHaveBeenCalled();
    expect(JSON.parse(screen.getByTestId('outline').dataset.to!).width).toBe(40);
  });

  test('Back cancels opening a door without interrupting the restored window', () => {
    const { container } = render(
      <WindowOpenAnimationProvider>
        <TestConsumer door={() => new DOMRect(10, 10, 30, 60)} />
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
    const door = vi.fn(() => new DOMRect(10, 10, 30, 60));
    media.mockReturnValueOnce({ matches: true } as MediaQueryList);
    const { container } = render(
      <WindowOpenAnimationProvider>
        <TestConsumer door={door} />
        <TestCloseConsumer />
      </WindowOpenAnimationProvider>,
    );
    act(() => screen.getByTestId('open-btn').click());
    expect(mockOpenWindow).toHaveBeenCalledOnce();
    expect(mockStartCursorOverride).not.toHaveBeenCalled();
    expect(container.querySelector('div')).toBeNull();
    storeState.windows = { city: {}, 'test-win': { id: 'test-win', openerWindowId: 'city' } };
    media.mockReturnValueOnce({ matches: true } as MediaQueryList);
    act(() => screen.getByTestId('close-btn').click());
    expect(door).not.toHaveBeenCalled();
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
