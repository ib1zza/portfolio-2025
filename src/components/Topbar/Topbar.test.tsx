import { act, fireEvent, render, screen } from '@testing-library/react';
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
  mockCreateApplicationAlias,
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
  mockCreateApplicationAlias: vi.fn(),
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

const mockFsState = {
  items: {} as Record<string, unknown>,
  activeItemId: null as string | null,
  setActive: mockSetActive,
  createApplicationAlias: mockCreateApplicationAlias,
  cleanUpChildren: mockCleanUpChildren,
  resetLayout: mockResetLayout,
  removeActive: mockRemoveActive,
  upsertSavedIconItem: vi.fn(),
};

vi.mock('../../store/useFileSystem', () => {
  const hook = (selector: (s: typeof mockFsState) => unknown) => selector(mockFsState);
  return {
    useFileSystem: Object.assign(hook, { getState: () => mockFsState }),
  };
});

vi.mock('../WindowOpenAnimation', () => ({
  useWindowOpenAnimation: () => ({
    openWindowAnimated: vi.fn(),
    closeWindowAnimated: mockCloseWindowAnimated,
    cancelPendingOpens: vi.fn(),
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

  test('keeps disk commands in place and the menu focused while the active app loads', () => {
    const insert = vi.fn();
    render(<Topbar onInsertDisk={insert} />);
    const file = screen.getByText('File');
    fireEvent.pointerDown(file, { button: 0, isPrimary: true });
    expect(fireEvent.mouseDown(file, { button: 0 })).toBe(false);
    const disk = screen.getByText('Insert Disk…');
    const photos = screen.getByText('Import Photos…');
    act(() => {
      useMenuStore.setState({
        fileMenuOverrides: [{ title: 'Cut', action: vi.fn() }, { title: 'Copy', action: vi.fn() }],
      });
    });
    expect(screen.getByText('Insert Disk…')).toBe(disk);
    expect(screen.getByText('Import Photos…')).toBe(photos);
    expect(fireEvent.mouseDown(photos, { button: 0 })).toBe(false);
    expect(fireEvent.mouseDown(photos, { button: 2 })).toBe(true);
    fireEvent.pointerUp(photos, { button: 0, isPrimary: true });
    expect(insert).toHaveBeenCalledWith('photos');
    expect(file).toHaveAttribute('aria-expanded', 'false');
  });

  test('lists Terminal, Chooser, Puzzle and Shut Down in the Apple menu', () => {
    render(<Topbar />);
    fireEvent.pointerDown(screen.getByText('¤'), { button: 0, isPrimary: true });
    expect(screen.getByText('Terminal')).toBeInTheDocument();
    expect(screen.getByText('MacWeb')).toBeInTheDocument();
    expect(screen.getByText('ResEdit')).toBeInTheDocument();
    expect(screen.getByText('Chooser')).toBeInTheDocument();
    expect(screen.getByText('Puzzle')).toBeInTheDocument();
    expect(screen.getByText('Scrapbook')).toBeInTheDocument();
    expect(screen.getByText('Print Lab')).toBeInTheDocument();
    expect(screen.getByText('Clockwork')).toBeInTheDocument();
    expect(screen.getByText('Finder Heights')).toBeInTheDocument();
    expect(screen.getByText('Sound')).toBeInTheDocument();
    expect(screen.getByText('About This Macintosh...')).toBeInTheDocument();
    expect(screen.getByText('Shut Down...')).toBeInTheDocument();
    expect(screen.queryByText('Show Balloons')).not.toBeInTheDocument();
  });

  test('navigates the Apple menu with arrows and restores focus on Escape', () => {
    render(<Topbar />);
    const apple = screen.getByRole('button', { name: 'Apple menu' });
    fireEvent.keyDown(apple, { key: 'ArrowDown' });
    expect(screen.getByText('About This Macintosh...')).toHaveFocus();
    fireEvent.keyDown(document.activeElement!, { key: 'ArrowUp' });
    expect(screen.getByText('Shut Down...')).toHaveFocus();
    fireEvent.keyDown(document.activeElement!, { key: 'Escape' });
    expect(apple).toHaveFocus();
    expect(apple).toHaveAttribute('aria-expanded', 'false');
  });

  test('opens Show Balloons from the help button', () => {
    render(<Topbar />);
    fireEvent.pointerDown(screen.getByRole('button', { name: 'Help' }), { button: 0, isPrimary: true });
    expect(screen.getByText('Welcome…')).toBeInTheDocument();
    expect(screen.getByText('Show Balloons')).toBeInTheDocument();
  });

  test('marks the balloons help control as mobile-hidden', () => {
    render(<Topbar />);
    const help = screen.getByRole('button', { name: 'Help' });
    expect(help.parentElement?.className).toMatch(/mobileHidden/);
  });

  test('hides the sound toggle on mobile and keeps Sound in the Apple menu', () => {
    render(<Topbar />);
    expect(
      screen.getByRole('button', { name: /Mute Sound|Unmute Sound/ }).parentElement
        ?.className,
    ).toMatch(/mobileHidden/);

    fireEvent.pointerDown(screen.getByText('¤'), { button: 0, isPrimary: true });
    expect(screen.getByText('Sound')).toBeInTheDocument();
  });

  test('shows only the first custom menu tab on mobile', () => {
    useMenuStore.setState({
      customTabs: [
        { title: 'Tools', submenu: [{ title: 'Pencil', action: vi.fn() }] },
        { title: 'Image', submenu: [{ title: 'Clear Canvas', action: vi.fn() }] },
      ],
    });

    render(<Topbar />);
    expect(screen.getByText('Tools').parentElement?.className).not.toMatch(
      /mobileHidden/,
    );
    expect(screen.getByText('Image').parentElement?.className).toMatch(
      /mobileHidden/,
    );
  });

  test('renders clock and switches to date for 3 seconds on click', () => {
    vi.useFakeTimers();
    render(<Topbar />);
    const clockPattern = /^\d{1,2}:\d{2}\s?(AM|PM)?$/i;
    const clockButton = screen.getByRole('button', { name: /Current time/i });
    expect(clockButton).toBeInTheDocument();
    expect(clockButton.textContent).toMatch(clockPattern);

    fireEvent.click(clockButton);

    const now = new Date();
    const expectedDate = `${now.getDate()}/${now.getMonth() + 1}/${String(now.getFullYear() % 100).padStart(2, '0')}`;
    expect(clockButton.textContent).toBe(expectedDate);

    act(() => {
      vi.advanceTimersByTime(3000);
    });

    expect(clockButton.textContent).toMatch(clockPattern);
    vi.useRealTimers();
  });

  test('disables Make Alias in File menu when no item is active', () => {
    mockFsState.activeItemId = null;
    mockFsState.items = {};

    render(<Topbar />);
    fireEvent.pointerDown(screen.getByText('File'), { button: 0, isPrimary: true });

    const makeAliasItem = screen.getByText('Make Alias');
    expect(makeAliasItem).toBeInTheDocument();
    expect(makeAliasItem.className).toMatch(/disabled/);

    fireEvent.pointerUp(makeAliasItem, { button: 0, isPrimary: true });
    expect(mockCreateApplicationAlias).not.toHaveBeenCalled();
  });

  test('enables Make Alias when an application is active and creates alias on click', () => {
    mockFsState.activeItemId = 'puzzle';
    mockFsState.items = {
      puzzle: {
        id: 'puzzle',
        name: 'Puzzle',
        type: 'app',
        parentId: 'applications',
      },
    };

    render(<Topbar />);
    fireEvent.pointerDown(screen.getByText('File'), { button: 0, isPrimary: true });

    const makeAliasItem = screen.getByText('Make Alias');
    expect(makeAliasItem).toBeInTheDocument();
    expect(makeAliasItem.className).not.toMatch(/disabled/);

    fireEvent.pointerUp(makeAliasItem, { button: 2, isPrimary: true });
    expect(mockCreateApplicationAlias).not.toHaveBeenCalled();
    fireEvent.pointerUp(makeAliasItem, { button: 0, isPrimary: true });
    expect(mockCreateApplicationAlias).toHaveBeenCalledWith('puzzle');
  });

  test('disables Make Alias when the application already has an alias on the desktop', () => {
    mockFsState.activeItemId = 'puzzle';
    mockFsState.items = {
      puzzle: {
        id: 'puzzle',
        name: 'Puzzle',
        type: 'app',
        parentId: 'applications',
      },
      'alias-puzzle': {
        id: 'alias-puzzle',
        name: 'Puzzle',
        type: 'alias',
        parentId: 'root',
        targetId: 'puzzle',
      },
    };

    render(<Topbar />);
    fireEvent.pointerDown(screen.getByText('File'), { button: 0, isPrimary: true });

    const makeAliasItem = screen.getByText('Make Alias');
    expect(makeAliasItem).toBeInTheDocument();
    expect(makeAliasItem.className).toMatch(/disabled/);

    fireEvent.pointerUp(makeAliasItem, { button: 0, isPrimary: true });
    expect(mockCreateApplicationAlias).not.toHaveBeenCalled();
  });

  test('dynamically updates Make Alias enabled state when active item changes', () => {
    mockFsState.activeItemId = null;
    mockFsState.items = {
      modelViewer: {
        id: 'modelViewer',
        name: 'Model Viewer',
        type: 'app',
        parentId: 'applications',
      },
    };

    const { rerender } = render(<Topbar />);
    fireEvent.pointerDown(screen.getByText('File'), { button: 0, isPrimary: true });
    expect(screen.getByText('Make Alias').className).toMatch(/disabled/);

    // User selects the app
    mockFsState.activeItemId = 'modelViewer';
    rerender(<Topbar />);

    expect(screen.getByText('Make Alias').className).not.toMatch(/disabled/);
    fireEvent.pointerUp(screen.getByText('Make Alias'), { button: 0, isPrimary: true });
    expect(mockCreateApplicationAlias).toHaveBeenCalledWith('modelViewer');
  });
});
