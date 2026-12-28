import { act, render, screen, fireEvent, waitFor } from '@testing-library/react';
import { expect, test, describe, vi, beforeEach, afterEach } from 'vitest';

Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: vi.fn().mockReturnValue({ matches: false }),
});

const hoisted = vi.hoisted(() => {
  function makeStoreMock(state: Record<string, unknown>) {
    const hook = (selector: (s: Record<string, unknown>) => unknown) => selector(state);
    hook.getState = () => state;
    return hook;
  }

  const motionMock = {
    motion: {
      div: ({ children, ...divProps }: Record<string, unknown>) => {
        return <div {...divProps}>{children as React.ReactNode}</div>;
      },
    },
  };

  const mockGetChildItems = vi.fn((): unknown[] => []);

  const fsState = {
    items: {
      root: {
        id: 'root',
        type: 'folder',
        name: 'Desktop',
        children: [] as string[],
        position: { x: 0, y: 0 },
      },
      welcome: {
        id: 'welcome',
        type: 'file',
        name: 'Welcome to This Macintosh',
        parentId: 'systemFolder',
        documentStyle: 'welcome',
      },
    } as Record<string, unknown>,
    activeItemId: null as string | null,
    setActive: vi.fn(),
    removeActive: vi.fn(),
    cleanUpChildren: vi.fn(),
    resetLayout: vi.fn(),
    upsertSavedIconItem: vi.fn(),
    syncStagePositions: vi.fn(),
  };

  const wmState = {
    windows: {},
    windowIds: [],
    focusedWindowId: undefined as string | undefined,
    windowHistory: {},
    openFileIds: {},
    openWindow: vi.fn(),
    closeWindow: vi.fn(),
    focusWindow: vi.fn(),
    closeAllWindows: vi.fn(),
    resetWindows: vi.fn(),
    closeFocusedWindow: vi.fn(),
    moveWindow: vi.fn(),
    unfocusAll: vi.fn(),
    updateWindowBounds: vi.fn(),
    clampWindowsToViewport: vi.fn(),
  };

  const openWinAnimated = vi.fn();
  const closeWinAnimated = vi.fn();
  const recClick = vi.fn();
  const recOpen = vi.fn();

  return { motionMock, makeStoreMock, mockGetChildItems, fsState, wmState, openWinAnimated, closeWinAnimated, recClick, recOpen };
});

vi.mock('motion/react', () => hoisted.motionMock);

vi.mock('../../store/useWindowManager', () => ({
  useWindowManager: hoisted.makeStoreMock(hoisted.wmState),
}));

vi.mock('../../store/useFileSystem', () => {
  const hook = (selector: (s: Record<string, unknown>) => unknown) => selector(hoisted.fsState);
  return {
    useFileSystem: Object.assign(hook, { getState: () => hoisted.fsState }),
    getChildItems: hoisted.mockGetChildItems,
    getState: () => hoisted.fsState,
  };
});

vi.mock('../WindowOpenAnimation', () => ({
  WindowOpenAnimationProvider: ({ children }: { children: React.ReactNode }) => (
    <div data-testid="animation-provider">{children}</div>
  ),
  useWindowOpenAnimation: () => ({
    openWindowAnimated: hoisted.openWinAnimated,
    closeWindowAnimated: hoisted.closeWinAnimated,
  }),
}));

vi.mock('../../features/easter-eggs/EasterEggProvider', () => ({
  EasterEggProvider: ({ children }: { children: React.ReactNode }) => (
    <div data-testid="easter-egg-provider">{children}</div>
  ),
}));

vi.mock('../../features/easter-eggs/EasterEggContext', () => ({
  useEasterEggs: () => ({
    canRevealLastDisk: false,
    isShiftHeld: false,
    recordDesktopBackgroundClick: hoisted.recClick,
    recordItemOpenRequest: hoisted.recOpen,
    recordTrashClick: vi.fn(),
    revealLastDiskFromSpecial: vi.fn(),
    runSpecialAction: vi.fn(),
  }),
}));

vi.mock('../../features/easter-eggs/useEasterEggProgress', () => ({
  useEasterEggProgress: (selector: (s: Record<string, unknown>) => unknown) =>
    selector({ markFound: vi.fn(), found: {}, foundEggIds: [] }),
}));

import { useOnboarding } from '../../features/onboarding/useOnboarding';
import { useSystemDialogs } from '../../store/useSystemDialogs';
import { usePictureDisk } from '../../features/scrapbook/usePictureDisk';
import * as diskFiles from '../../features/scrapbook/disk';
import { Desktop } from './Desktop';

function renderDesktop() {
  return render(<Desktop />);
}

describe('Desktop', () => {
  afterEach(() => {
    usePictureDisk.getState().eject();
    vi.restoreAllMocks();
  });
  beforeEach(() => {
    vi.clearAllMocks();
    useOnboarding.setState({ seen: true });
    useSystemDialogs.setState({ dialog: null, isShutDown: false });
    hoisted.fsState.activeItemId = null;
    hoisted.fsState.items = {
      root: {
        id: 'root',
        type: 'folder',
        name: 'Desktop',
        children: [],
        position: { x: 0, y: 0 },
      },
      welcome: {
        id: 'welcome',
        type: 'file',
        name: 'Welcome to This Macintosh',
        parentId: 'systemFolder',
        documentStyle: 'welcome',
      },
    };
    hoisted.wmState.windowIds = [];
    hoisted.wmState.focusedWindowId = undefined;
  });

  test('renders without crashing', () => {
    const { container } = renderDesktop();
    expect(container.firstChild).toBeInTheDocument();
  });

  test('renders Topbar', () => {
    renderDesktop();
    expect(screen.getByText('¤')).toBeInTheDocument();
    expect(screen.getByText('File')).toBeInTheDocument();
  });

  test('File offers the disk picker for keyboard users', () => {
    renderDesktop();
    const input = screen.getByLabelText('Insert a picture disk');
    const choose = vi.spyOn(input, 'click').mockImplementation(() => {});
    fireEvent.keyDown(screen.getByText('File'), { key: 'ArrowDown' });
    const insert = screen.getByRole('button', { name: 'Insert Disk…' });
    expect(insert).toHaveFocus();
    fireEvent.click(insert);
    expect(choose).toHaveBeenCalledOnce();
  });

  test('ignores normal drags and refuses multiple disks or a drop over a modal', () => {
    const { container } = renderDesktop();
    const desktop = container.querySelector('[data-desktop]')!;
    const file = new File(['x'], 'studio.macdisk');
    const drop = (files: File[]) => fireEvent.drop(desktop, { dataTransfer: { files } });
    expect(drop([])).toBe(true);
    expect(drop([new File(['x'], 'notes.txt')])).toBe(false);
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(drop([file, file])).toBe(false);
    expect(screen.getByText(/Choose one .macdisk/)).toBeVisible();
    expect(drop([file])).toBe(false);
    expect(hoisted.openWinAnimated).not.toHaveBeenCalled();
  });

  test('a PNG over a disk preview neither opens a browser tab nor starts a photo import', () => {
    const { container } = renderDesktop();
    const book = document.createElement('section');
    book.dataset.windowId = 'scrapbook';
    const preview = book.appendChild(document.createElement('img'));
    container.querySelector('[data-desktop]')!.appendChild(book);
    const dataTransfer = { types: ['Files'], files: [new File(['x'], 'cover.png')], dropEffect: '' };
    expect(fireEvent.dragOver(preview, { dataTransfer })).toBe(false);
    expect(dataTransfer.dropEffect).toBe('copy');
    expect(fireEvent.drop(preview, { dataTransfer })).toBe(false);
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(hoisted.openWinAnimated).not.toHaveBeenCalled();
  });

  test('Back cancels a slow disk read and the next insertion can finish first', async () => {
    hoisted.fsState.items.scrapbook = {
      id: 'scrapbook', type: 'app', app: 'scrapbook', name: 'Scrapbook',
    };
    const slow = new File(['x'], 'slow.macdisk');
    const next = [{ name: 'next.png', dataUrl: 'data:image/png;base64,abc' }];
    let resume!: (value: string) => void;
    const text = vi.spyOn(slow, 'text').mockReturnValue(new Promise((resolve) => { resume = resolve; }));
    const read = vi.spyOn(diskFiles, 'readDisk');
    renderDesktop();
    const choose = (file: File) => fireEvent.change(screen.getByLabelText('Insert a picture disk'), {
      target: { files: [file] },
    });
    choose(slow);
    await waitFor(() => expect(text).toHaveBeenCalledOnce());
    fireEvent(window, new PopStateEvent('popstate'));
    expect(read.mock.calls[0][1]?.aborted).toBe(true);
    read.mockResolvedValueOnce(next);
    choose(new File(['x'], 'next.macdisk'));
    await waitFor(() => expect(hoisted.openWinAnimated).toHaveBeenCalledOnce());
    await act(async () => { resume('bad data'); });
    expect(hoisted.openWinAnimated).toHaveBeenCalledOnce();
    expect(usePictureDisk.getState().pictures).toEqual(next);
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  test('offers multiple photos in File and leaves application image drops alone', () => {
    const { container } = renderDesktop();
    const input = screen.getByLabelText('Import photos');
    const choose = vi.spyOn(input, 'click').mockImplementation(() => {});
    expect(input).toHaveAttribute('multiple');
    fireEvent.keyDown(screen.getByText('File'), { key: 'ArrowDown' });
    fireEvent.click(screen.getByRole('button', { name: 'Import Photos…' }));
    expect(choose).toHaveBeenCalledOnce();
    const target = document.createElement('div');
    target.dataset.windowId = 'ditherStudio';
    container.querySelector('[data-desktop]')!.appendChild(target);
    expect(fireEvent.drop(target, { dataTransfer: { files: [new File(['x'], 'cover.png')] } })).toBe(true);
    expect(hoisted.openWinAnimated).not.toHaveBeenCalled();
  });

  test('validates a replacement before asking to end an active exhibition', async () => {
    const old = [{ name: 'old.png', dataUrl: 'data:image/png;base64,abc' }];
    const next = [{ name: 'new.png', dataUrl: 'data:image/png;base64,def' }];
    usePictureDisk.getState().insert(old);
    usePictureDisk.getState().exhibit();
    hoisted.fsState.items.scrapbook = {
      id: 'scrapbook', type: 'app', app: 'scrapbook', name: 'Scrapbook',
    };
    vi.spyOn(diskFiles, 'readDisk')
      .mockRejectedValueOnce(new Error('Damaged file'))
      .mockResolvedValue(next);
    const { container } = renderDesktop();
    const desktop = container.querySelector('[data-desktop]')!;
    const drop = () => fireEvent.drop(desktop, {
      dataTransfer: { files: [new File(['test'], 'Studio.MACDISK')] },
    });
    drop();
    fireEvent.click(await screen.findByRole('button', { name: 'OK' }));
    expect(usePictureDisk.getState().pictures).toEqual(old);
    drop();
    fireEvent.click(await screen.findByRole('button', { name: 'Cancel' }));
    expect(usePictureDisk.getState().exhibition?.[0].name).toBe('old.png');
    expect(hoisted.openWinAnimated).not.toHaveBeenCalled();
    drop();
    fireEvent.click(await screen.findByRole('button', { name: 'Replace' }));
    expect(hoisted.openWinAnimated).toHaveBeenCalledWith(expect.objectContaining({ id: 'scrapbook' }));
    expect(usePictureDisk.getState()).toMatchObject({
      exhibition: null, pictures: next, previewRequested: true,
    });
  });

  test('background click removes active and unfocuses', () => {
    const { container } = renderDesktop();
    const desktopEl = container.firstChild!.firstChild!.firstChild;
    fireEvent.click(desktopEl!);
    expect(hoisted.recClick).toHaveBeenCalled();
    expect(hoisted.fsState.removeActive).toHaveBeenCalled();
    expect(hoisted.wmState.unfocusAll).toHaveBeenCalled();
  });

  test('Escape key removes active and unfocuses', () => {
    renderDesktop();
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(hoisted.fsState.removeActive).toHaveBeenCalled();
    expect(hoisted.wmState.unfocusAll).toHaveBeenCalled();
  });

  test('Enter key opens folder item', () => {
    hoisted.fsState.activeItemId = 'folder1';
    hoisted.fsState.items = {
      root: hoisted.fsState.items.root,
      folder1: { id: 'folder1', type: 'folder', name: 'Folder 1', parentId: 'root', position: { x: 0, y: 0 }, children: [] },
    };
    renderDesktop();
    fireEvent.keyDown(document, { key: 'Enter' });
    expect(hoisted.recOpen).toHaveBeenCalledWith('folder1');
  });

  test('Enter key opens the Trash window', () => {
    hoisted.fsState.activeItemId = 'trash';
    hoisted.fsState.items = {
      root: hoisted.fsState.items.root,
      trash: { id: 'trash', type: 'folder', name: 'Trash', parentId: 'root', position: { x: 0, y: 0 }, children: [] },
    };
    renderDesktop();
    fireEvent.keyDown(document, { key: 'Enter' });
    expect(hoisted.recOpen).toHaveBeenCalledWith('trash');
    expect(hoisted.openWinAnimated).toHaveBeenCalled();
  });

  test('Enter key without active item does nothing', () => {
    renderDesktop();
    fireEvent.keyDown(document, { key: 'Enter' });
    expect(hoisted.recOpen).not.toHaveBeenCalled();
    expect(hoisted.fsState.setActive).not.toHaveBeenCalled();
  });

  test('arrow key spatial navigation favors same row', () => {
    const rects: Record<string, DOMRect> = {
      item1: { left: 240, right: 312, top: 180, bottom: 244, width: 72, height: 64, x: 240, y: 180, toJSON: () => {} } as DOMRect,
      item2: { left: 136, right: 208, top: 180, bottom: 244, width: 72, height: 64, x: 136, y: 180, toJSON: () => {} } as DOMRect,
      item3: { left: 136, right: 208, top: 110, bottom: 174, width: 72, height: 64, x: 136, y: 110, toJSON: () => {} } as DOMRect,
    };

    const spy = vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function(this: HTMLElement) {
      const id = this.getAttribute('data-finder-item-id');
      if (id && rects[id]) {
        return rects[id];
      }
      return { left: 0, right: 0, top: 0, bottom: 0, width: 0, height: 0, x: 0, y: 0, toJSON: () => {} } as DOMRect;
    });

    hoisted.fsState.activeItemId = 'item1';
    hoisted.fsState.items = {
      root: hoisted.fsState.items.root,
      item1: { id: 'item1', type: 'folder', name: 'Item 1', parentId: 'root', position: { x: 240, y: 180 }, children: [] },
      item2: { id: 'item2', type: 'folder', name: 'Item 2', parentId: 'root', position: { x: 136, y: 180 }, children: [] },
      item3: { id: 'item3', type: 'folder', name: 'Item 3', parentId: 'root', position: { x: 136, y: 110 }, children: [] },
    };
    hoisted.mockGetChildItems.mockReturnValue([
      hoisted.fsState.items.item1,
      hoisted.fsState.items.item2,
      hoisted.fsState.items.item3,
    ]);

    renderDesktop();
    fireEvent.keyDown(document, { key: 'ArrowLeft' });
    expect(hoisted.fsState.setActive).toHaveBeenCalledWith('item2');

    spy.mockRestore();
  });

  test('arrow key spatial navigation works inside an active folder window', () => {
    const rects: Record<string, DOMRect> = {
      sub1: { left: 100, right: 172, top: 100, bottom: 164, width: 72, height: 64, x: 100, y: 100, toJSON: () => {} } as DOMRect,
      sub2: { left: 200, right: 272, top: 100, bottom: 164, width: 72, height: 64, x: 200, y: 100, toJSON: () => {} } as DOMRect,
    };

    const spy = vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function(this: HTMLElement) {
      const id = this.getAttribute('data-finder-item-id');
      if (id && rects[id]) {
        return rects[id];
      }
      return { left: 0, right: 0, top: 0, bottom: 0, width: 0, height: 0, x: 0, y: 0, toJSON: () => {} } as DOMRect;
    });

    hoisted.wmState.focusedWindowId = 'folderWindow';
    hoisted.wmState.windows = {
      folderWindow: { id: 'folderWindow', fileId: 'folderWindow' },
    };
    hoisted.fsState.activeItemId = 'sub1';
    hoisted.fsState.items = {
      root: hoisted.fsState.items.root,
      folderWindow: { id: 'folderWindow', type: 'folder', name: 'Folder Window', parentId: 'root', position: { x: 0, y: 0 }, children: ['sub1', 'sub2'] },
      sub1: { id: 'sub1', type: 'file', name: 'Sub 1', parentId: 'folderWindow', position: { x: 100, y: 100 } },
      sub2: { id: 'sub2', type: 'file', name: 'Sub 2', parentId: 'folderWindow', position: { x: 200, y: 100 } },
    };
    hoisted.mockGetChildItems.mockReturnValue([
      hoisted.fsState.items.sub1,
      hoisted.fsState.items.sub2,
    ]);

    renderDesktop();
    fireEvent.keyDown(document, { key: 'ArrowRight' });
    expect(hoisted.fsState.setActive).toHaveBeenCalledWith('sub2');

    spy.mockRestore();
  });

  test('arrow key navigation is ignored when a non-folder window is focused', () => {
    hoisted.wmState.focusedWindowId = 'appWindow';
    hoisted.wmState.windows = {
      appWindow: { id: 'appWindow', fileId: 'appWindow' },
    };
    hoisted.fsState.activeItemId = 'item1';
    hoisted.fsState.items = {
      root: hoisted.fsState.items.root,
      appWindow: { id: 'appWindow', type: 'app', name: 'App Window', parentId: 'root', position: { x: 0, y: 0 } },
      item1: { id: 'item1', type: 'file', name: 'Item 1', parentId: 'root', position: { x: 0, y: 0 } },
    };
    hoisted.mockGetChildItems.mockReturnValue([
      hoisted.fsState.items.item1,
    ]);

    renderDesktop();
    fireEvent.keyDown(document, { key: 'ArrowRight' });
    expect(hoisted.fsState.setActive).not.toHaveBeenCalled();
  });

  test('opens welcome on first visit at root', () => {
    useOnboarding.setState({ seen: false });
    renderDesktop();
    expect(hoisted.openWinAnimated).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'welcome', title: 'Welcome to This Macintosh' }),
    );
  });

  test('an invitation skips the first welcome without marking onboarding as seen', async () => {
    vi.stubEnv('VITE_WORK_INDEX_URL', 'https://work.example');
    useOnboarding.setState({ seen: false });
    history.replaceState(null, '', '/#studio-v1?print=recipe');
    try {
      const { unmount } = renderDesktop();
      await waitFor(() => expect(document.querySelector('iframe')).toBeInTheDocument());
      expect(hoisted.openWinAnimated).not.toHaveBeenCalled();
      expect(useOnboarding.getState().seen).toBe(false);
      fireEvent.error(document.querySelector('iframe')!);
      expect(screen.getByRole('dialog', { name: 'Picture Disk' })).toHaveTextContent('File → Insert Disk');
      fireEvent.click(screen.getByRole('button', { name: 'OK' }));
      expect(screen.queryByRole('dialog')).toBeNull();
      unmount();
      renderDesktop();
      expect(hoisted.openWinAnimated).toHaveBeenCalledWith(expect.objectContaining({ id: 'welcome' }));
    } finally {
      history.replaceState(null, '', '/');
      vi.unstubAllEnvs();
    }
  });

  test('does not open welcome after it was seen', () => {
    renderDesktop();
    expect(hoisted.openWinAnimated).not.toHaveBeenCalledWith(
      expect.objectContaining({ id: 'welcome' }),
    );
  });

  test('syncs icons and clamps windows on window resize', () => {
    renderDesktop();
    fireEvent(window, new Event('resize'));
    expect(hoisted.fsState.syncStagePositions).toHaveBeenCalled();
    expect(hoisted.wmState.clampWindowsToViewport).toHaveBeenCalled();
  });

  test('syncs icons and clamps windows on fullscreenchange', () => {
    renderDesktop();
    fireEvent(document, new Event('fullscreenchange'));
    expect(hoisted.fsState.syncStagePositions).toHaveBeenCalled();
    expect(hoisted.wmState.clampWindowsToViewport).toHaveBeenCalled();
  });

});
