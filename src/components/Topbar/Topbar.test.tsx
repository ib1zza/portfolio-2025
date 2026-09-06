import { fireEvent, render, screen } from '@testing-library/react';
import { expect, test, describe, vi, beforeEach } from 'vitest';

Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: vi.fn().mockReturnValue({ matches: false }),
});

const {
  mockOpenWindow,
  mockCloseAllWindows,
  mockResetWindows,
  mockFocusWindow,
  mockCloseWindow,
  mockSetActive,
  mockCleanUpChildren,
  mockResetLayout,
  mockRemoveActive,
  mockCloseWindowAnimated,
  mockMarkFound,
  mockRunSpecialAction,
} = vi.hoisted(() => ({
  mockOpenWindow: vi.fn(),
  mockCloseAllWindows: vi.fn(),
  mockResetWindows: vi.fn(),
  mockFocusWindow: vi.fn(),
  mockCloseWindow: vi.fn(),
  mockSetActive: vi.fn(),
  mockCleanUpChildren: vi.fn(),
  mockResetLayout: vi.fn(),
  mockRemoveActive: vi.fn(),
  mockCloseWindowAnimated: vi.fn(),
  mockMarkFound: vi.fn(),
  mockRunSpecialAction: vi.fn(),
}));

vi.mock('../../store/useWindowManager', () => ({
  useWindowManager: (selector: (state: Record<string, unknown>) => unknown) =>
    selector({
      focusedWindowId: undefined,
      windows: {},
      windowIds: [],
      openFileIds: {},
      windowHistory: {},
      openWindow: mockOpenWindow,
      closeAllWindows: mockCloseAllWindows,
      resetWindows: mockResetWindows,
      focusWindow: mockFocusWindow,
      closeWindow: mockCloseWindow,
      closeFocusedWindow: vi.fn(),
      moveWindow: vi.fn(),
      unfocusAll: vi.fn(),
      updateWindowBounds: vi.fn(),
    }),
}));

vi.mock('../../store/useFileSystem', () => {
  const state = {
    items: {},
    setActive: mockSetActive,
    cleanUpChildren: mockCleanUpChildren,
    resetLayout: mockResetLayout,
    removeActive: mockRemoveActive,
    upsertSavedIconItem: vi.fn(),
  };
  const hook = (selector: (s: typeof state) => unknown) => selector(state);
  return {
    useFileSystem: Object.assign(hook, { getState: () => state }),
  };
});

vi.mock('../WindowOpenAnimation', () => ({
  useWindowOpenAnimation: () => ({
    openWindowAnimated: vi.fn(),
    closeWindowAnimated: mockCloseWindowAnimated,
  }),
}));

vi.mock('../../features/easter-eggs/EasterEggContext', () => ({
  useEasterEggs: () => ({
    canRevealLastDisk: false,
    isShiftHeld: false,
    revealLastDiskFromSpecial: vi.fn(),
    runSpecialAction: mockRunSpecialAction,
  }),
}));

vi.mock('../../features/easter-eggs/useEasterEggProgress', () => ({
  useEasterEggProgress: (selector: (state: Record<string, unknown>) => unknown) =>
    selector({ markFound: mockMarkFound, found: {} }),
}));

vi.mock('../../utils/uiScale', () => ({
  getUiScale: () => 1,
  isDesktopUiScale: () => true,
  isTabletUiScale: () => false,
  isMobileUiScale: () => false,
  scaleUiValue: (v: number) => v,
  scaleUiSize: (s: { width: number; height: number }) => s,
}));

import { useMenuStore } from '../../store/useMenuStore';
import { Topbar } from './Topbar';

describe('Topbar', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useMenuStore.setState({
      fileMenuOverrides: null,
      editMenuOverrides: [{ title: 'Undo', action: vi.fn() }],
      customTabs: [],
    });
  });

  test('renders all main tabs', () => {
    render(<Topbar />);
    expect(screen.getByText('¤')).toBeInTheDocument();
    expect(screen.getByText('File')).toBeInTheDocument();
    expect(screen.getByText('Edit')).toBeInTheDocument();
    expect(screen.getByText('Special')).toBeInTheDocument();
  });

  test('lists Terminal, Chooser, Puzzle and Shut Down in the Apple menu', () => {
    render(<Topbar />);
    fireEvent.pointerDown(screen.getByText('¤'));
    expect(screen.getByText('Terminal')).toBeInTheDocument();
    expect(screen.getByText('MacWeb')).toBeInTheDocument();
    expect(screen.getByText('ResEdit')).toBeInTheDocument();
    expect(screen.getByText('Chooser')).toBeInTheDocument();
    expect(screen.getByText('Puzzle')).toBeInTheDocument();
    expect(screen.getByText('Scrapbook')).toBeInTheDocument();
    expect(screen.getByText('Sound')).toBeInTheDocument();
    expect(screen.getByText('About This Macintosh...')).toBeInTheDocument();
    expect(screen.getByText('Shut Down...')).toBeInTheDocument();
    expect(screen.getByText('Show Balloons')).toBeInTheDocument();
  });

  test('renders clock', () => {
    render(<Topbar />);
    const clockPattern = /^\d{1,2}:\d{2}\s?(AM|PM)?$/i;
    const clockElements = screen.getAllByText(clockPattern);
    expect(clockElements.length).toBeGreaterThanOrEqual(1);
  });
});
