import { render, screen, fireEvent } from '@testing-library/react';
import { expect, test, describe, vi, beforeEach } from 'vitest';

const mocks = vi.hoisted(() => {
  const openWindowAnimated = vi.fn();
  const focusWindow = vi.fn();
  const unfocusAll = vi.fn();
  const setActive = vi.fn();
  const moveItem = vi.fn();
  const deleteSavedIconItem = vi.fn();
  const moveToTrash = vi.fn();
  const restoreFromTrash = vi.fn();
  const getItemById = vi.fn();
  const fileOpen = vi.fn();
  const recordItemOpenRequest = vi.fn();
  const recordTrashClick = vi.fn();

  return {
    openWindowAnimated,
    focusWindow,
    unfocusAll,
    setActive,
    moveItem,
    deleteSavedIconItem,
    moveToTrash,
    restoreFromTrash,
    getItemById,
    fileOpen,
    recordItemOpenRequest,
    recordTrashClick,
    windowManagerState: {
      openFileIds: {} as Record<string, true>,
      focusedWindowId: undefined as string | undefined,
    },
  };
});

vi.mock('../WindowOpenAnimation', () => ({
  useWindowOpenAnimation: () => ({
    openWindowAnimated: mocks.openWindowAnimated,
    closeWindowAnimated: vi.fn(),
  }),
}));

vi.mock('../../store/useWindowManager', () => ({
  useWindowManager: (selector: (s: Record<string, unknown>) => unknown) =>
    selector({
      focusWindow: mocks.focusWindow,
      unfocusAll: mocks.unfocusAll,
      openFileIds: mocks.windowManagerState.openFileIds,
      focusedWindowId: mocks.windowManagerState.focusedWindowId,
    }),
}));

vi.mock('../../store/useFileSystem', () => {
  const state = {
    setActive: mocks.setActive,
    activeItemId: null,
    moveItem: mocks.moveItem,
    deleteSavedIconItem: mocks.deleteSavedIconItem,
    moveToTrash: mocks.moveToTrash,
    restoreFromTrash: mocks.restoreFromTrash,
    getItemById: mocks.getItemById,
    items: {} as Record<string, unknown>,
  };
  const hook = (selector: (s: typeof state) => unknown) => selector(state);
  return {
    useFileSystem: Object.assign(hook, { getState: () => state }),
    canTrashItem: (item?: { type?: string; savedIconId?: string; id?: string }) =>
      item?.type === 'app' && Boolean(item.savedIconId),
  };
});

vi.mock('../../hooks/useHaptics', () => ({
  useHaptics: () => ({ fileOpen: mocks.fileOpen }),
}));

vi.mock('../../features/easter-eggs/EasterEggContext', () => ({
  useEasterEggs: () => ({
    recordItemOpenRequest: mocks.recordItemOpenRequest,
    recordTrashClick: mocks.recordTrashClick,
  }),
}));

import { Folder } from './Folder';

describe('Folder', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.windowManagerState.openFileIds = {};
    mocks.windowManagerState.focusedWindowId = undefined;
  });

  test('renders folder name', () => {
    render(
      <Folder id="test-folder" name="Test Folder" position={{ x: 0, y: 0 }} />,
    );
    expect(screen.getByText('Test Folder')).toBeInTheDocument();
  });

  test('renders inside a FinderItem', () => {
    const { container } = render(
      <Folder id="test-folder" name="Test" position={{ x: 10, y: 20 }} />,
    );
    const item = container.querySelector('[data-finder-item-id="test-folder"]');
    expect(item).toBeInTheDocument();
  });

  test('sets active on click', () => {
    render(
      <Folder id="test-folder" name="Test" position={{ x: 0, y: 0 }} />,
    );
    const item = document.querySelector('[data-finder-item-id="test-folder"]')!;
    fireEvent.click(item);
    expect(mocks.setActive).toHaveBeenCalledWith('test-folder');
  });

  test('renders with custom icon type', () => {
    render(
      <Folder
        id="trash"
        name="Trash"
        icon="trash"
        position={{ x: 0, y: 0 }}
      />,
    );
    const item = document.querySelector('[data-finder-item-id="trash"]');
    expect(item).toBeInTheDocument();
  });

  test('click on trash records trash click', () => {
    render(
      <Folder id="trash" name="Trash" icon="trash" position={{ x: 0, y: 0 }} />,
    );
    const item = document.querySelector('[data-finder-item-id="trash"]')!;
    fireEvent.click(item);
    expect(mocks.recordTrashClick).toHaveBeenCalled();
  });

  test('click activates and unfocuses all on desktop', () => {
    render(
      <Folder id="folder1" name="Folder 1" position={{ x: 0, y: 0 }} />,
    );
    const item = document.querySelector('[data-finder-item-id="folder1"]')!;
    fireEvent.click(item);
    expect(mocks.setActive).toHaveBeenCalledWith('folder1');
    expect(mocks.unfocusAll).toHaveBeenCalled();
  });

  test('click with parentWindowId focuses parent window', () => {
    render(
      <Folder
        id="folder1"
        name="Folder 1"
        position={{ x: 0, y: 0 }}
        parentWindowId="win1"
      />,
    );
    const item = document.querySelector('[data-finder-item-id="folder1"]')!;
    fireEvent.click(item);
    expect(mocks.focusWindow).toHaveBeenCalledWith('win1');
  });

  test('double-click opens item', () => {
    mocks.getItemById.mockReturnValue({ id: 'folder1', type: 'folder' });
    render(
      <Folder id="folder1" name="Folder 1" position={{ x: 0, y: 0 }} />,
    );
    const item = document.querySelector('[data-finder-item-id="folder1"]')!;
    fireEvent.dblClick(item);
    expect(mocks.fileOpen).toHaveBeenCalled();
    expect(mocks.setActive).toHaveBeenCalledWith('folder1');
    expect(mocks.recordItemOpenRequest).toHaveBeenCalledWith('folder1');
    expect(mocks.openWindowAnimated).toHaveBeenCalled();
  });

  test('click on an already-open item focuses its window', () => {
    mocks.windowManagerState.openFileIds = { folder1: true };
    render(
      <Folder id="folder1" name="Folder 1" position={{ x: 0, y: 0 }} />,
    );
    const item = document.querySelector('[data-finder-item-id="folder1"]')!;
    fireEvent.click(item);
    expect(mocks.setActive).toHaveBeenCalledWith('folder1');
    expect(mocks.focusWindow).toHaveBeenCalledWith('folder1');
    expect(mocks.unfocusAll).not.toHaveBeenCalled();
  });

  test('double-click on an already-open item focuses instead of reopening', () => {
    mocks.windowManagerState.openFileIds = { folder1: true };
    render(
      <Folder id="folder1" name="Folder 1" position={{ x: 0, y: 0 }} />,
    );
    const item = document.querySelector('[data-finder-item-id="folder1"]')!;
    fireEvent.dblClick(item);
    expect(mocks.focusWindow).toHaveBeenCalledWith('folder1');
    expect(mocks.openWindowAnimated).not.toHaveBeenCalled();
    expect(mocks.fileOpen).not.toHaveBeenCalled();
  });

  test('double-click on trash opens the Trash window', () => {
    mocks.getItemById.mockReturnValue({
      id: 'trash',
      type: 'folder',
      name: 'Trash',
      children: [],
    });
    render(
      <Folder id="trash" name="Trash" icon="trash" position={{ x: 0, y: 0 }} />,
    );
    const item = document.querySelector('[data-finder-item-id="trash"]')!;
    fireEvent.dblClick(item);
    expect(mocks.fileOpen).toHaveBeenCalled();
    expect(mocks.openWindowAnimated).toHaveBeenCalled();
  });
});
