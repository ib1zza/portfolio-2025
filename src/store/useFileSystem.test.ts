import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { clearPendingStorageWrites } from '../utils/storage';

const localStorageMock = (() => {
  let store: Record<string, string> = {};
  return {
    getItem: vi.fn((key: string) => store[key] ?? null),
    setItem: vi.fn((key: string, value: string) => { store[key] = value; }),
    removeItem: vi.fn((key: string) => { delete store[key]; }),
    clear: vi.fn(() => { store = {}; }),
  };
})();

Object.defineProperty(window, 'localStorage', { value: localStorageMock, configurable: true });

vi.mock('../components/IconPainter/iconPainterDesktop', () => ({
  readSavedIcons: () => [],
  deleteSavedIcon: vi.fn(),
}));

vi.mock('../utils/uiScale', () => ({
  scaleUiValue: (v: number) => v,
  scaleUiSize: (s: { width: number; height: number }) => s,
}));

import { useFileSystem, getChildItems } from './useFileSystem';
import type { FileSystemItem } from './useFileSystem';

describe('useFileSystem', () => {
  beforeEach(() => {
    localStorageMock.clear();
    vi.clearAllMocks();
  });

  afterEach(() => {
    clearPendingStorageWrites();
  });

  it('initializes with Applications folder and desktop aliases', () => {
    const state = useFileSystem.getState();
    expect(state.items.applications?.type).toBe('folder');
    expect(state.items.iconPainter?.parentId).toBe('applications');
    expect(state.items['alias-ditherStudio']?.type).toBe('alias');
    expect(state.items['alias-assistant']?.type).toBe('alias');
    expect(state.items['alias-cv']?.type).toBe('alias');
    expect(state.items.mikhailCv?.parentId).toBe('about');
    expect(state.items.chooser?.type).toBe('app');
    expect(state.items.chooser?.parentId).toBe('contact');
    expect(
      state.items.contact?.type === 'folder' &&
        state.items.contact.children.includes('chooser'),
    ).toBe(true);
    expect(state.items.puzzle?.type).toBe('app');
    expect(state.items.puzzle?.parentId).toBe('applications');
    expect(
      state.items.applications?.type === 'folder' &&
        state.items.applications.children.includes('puzzle'),
    ).toBe(true);
    expect(state.items.scrapbook?.type).toBe('app');
    expect(state.items.scrapbook?.parentId).toBe('applications');
    expect(
      state.items.applications?.type === 'folder' &&
        state.items.applications.children.includes('scrapbook'),
    ).toBe(true);
    expect(state.items.sound?.type).toBe('app');
    expect(state.items.macWeb?.parentId).toBe('applications');
    expect(state.items.resEdit?.parentId).toBe('applications');
    expect(state.items.root.type === 'folder' && state.items.root.children.includes('iconPainter')).toBe(false);
    expect(state.items.root.type === 'folder' && state.items.root.children.includes('applications')).toBe(true);
  });

  it('mounts work folders in About Me and System Folder extensions', () => {
    const state = useFileSystem.getState();
    expect(state.items.outletHd?.type).toBe('folder');
    expect(state.items.outletHd?.parentId).toBe('about');
    expect(state.items.grokhotovHd?.type).toBe('folder');
    expect(state.items.grokhotovHd?.parentId).toBe('about');
    expect(state.items.apexHd?.type).toBe('folder');
    expect(state.items.apexHd?.parentId).toBe('about');
    expect(state.items.systemFolder?.type).toBe('folder');
    expect(state.items.extensions?.type).toBe('folder');

    const simplexAlias = state.items['alias-grokhotovHd-simplex'];
    expect(simplexAlias?.type).toBe('alias');
    if (simplexAlias?.type === 'alias') {
      expect(simplexAlias.targetId).toBe('project-simplex');
    }

    const outletAlias = state.items['alias-outletHd-3d-outlet'];
    expect(outletAlias?.type).toBe('alias');
    if (outletAlias?.type === 'alias') {
      expect(outletAlias.targetId).toBe('project-3d-outlet');
    }
    expect(state.items['alias-grokhotovHd-3d-outlet']).toBeUndefined();

    expect(state.items.apexHdRole?.type).toBe('file');
    expect(state.items['ext-nuxt']?.name).toBe('Nuxt.ext');
    expect(state.items['file-simplex-readme']?.type).toBe('file');
  });

  it('initializes with root folder and core items', () => {
    const state = useFileSystem.getState();
    const root = state.items.root;
    expect(root).toBeDefined();
    expect(root.type).toBe('folder');
    expect(root.children.length).toBeGreaterThan(0);
  });

  it('getChildren returns children for a folder', () => {
    const state = useFileSystem.getState();
    const children = state.getChildren('root');
    expect(Array.isArray(children)).toBe(true);
    expect(children.length).toBeGreaterThan(0);
    children.forEach((child) => {
      expect(child.parentId).toBe('root');
    });
  });

  it('getChildren returns children by parentId for non-root folders', () => {
    const state = useFileSystem.getState();
    const aboutFolder = state.items.about;
    expect(aboutFolder).toBeDefined();

    const children = state.getChildren('about');
    expect(children.length).toBeGreaterThan(0);
    children.forEach((child) => {
      expect(child.parentId).toBe('about');
    });
  });

  it('getChildren returns top-level items when parentId is null', () => {
    const state = useFileSystem.getState();
    const rootChildren = state.getChildren(null);
    expect(rootChildren.length).toBe(1);
    expect(rootChildren[0].id).toBe('root');
  });

  it('getItemById returns item by id', () => {
    const item = useFileSystem.getState().getItemById('about');
    expect(item).toBeDefined();
    expect(item?.id).toBe('about');
  });

  it('getItemById returns undefined for unknown id', () => {
    const item = useFileSystem.getState().getItemById('nonexistent');
    expect(item).toBeUndefined();
  });

  it('setActive sets activeItemId', () => {
    const { setActive } = useFileSystem.getState();
    setActive('about');

    expect(useFileSystem.getState().activeItemId).toBe('about');
  });

  it('setActive is no-op when same item is already active', () => {
    const { setActive } = useFileSystem.getState();
    setActive('about');

    const stateBefore = useFileSystem.getState();
    setActive('about');
    const stateAfter = useFileSystem.getState();

    expect(stateAfter).toBe(stateBefore);
  });

  it('removeActive clears activeItemId', () => {
    const { setActive, removeActive } = useFileSystem.getState();
    setActive('about');
    removeActive();

    expect(useFileSystem.getState().activeItemId).toBeNull();
  });

  it('removeActive is no-op when no item is active', () => {
    const { removeActive } = useFileSystem.getState();
    const stateBefore = useFileSystem.getState();
    removeActive();
    const stateAfter = useFileSystem.getState();
    expect(stateAfter).toBe(stateBefore);
  });

  it('moveItem updates item position', () => {
    const { moveItem } = useFileSystem.getState();
    const newPos = { x: 999, y: 888 };
    moveItem('about', newPos);

    expect(useFileSystem.getState().items.about.position).toEqual(newPos);
  });

  it('moveItem for unknown item is no-op', () => {
    const { moveItem } = useFileSystem.getState();
    const stateBefore = useFileSystem.getState();
    moveItem('nonexistent', { x: 0, y: 0 });
    const stateAfter = useFileSystem.getState();
    expect(stateAfter).toBe(stateBefore);
  });

  it('moveItem is no-op when position is unchanged', () => {
    const { moveItem } = useFileSystem.getState();
    const stateBefore = useFileSystem.getState();
    moveItem('about', stateBefore.items.about.position!);
    const stateAfter = useFileSystem.getState();
    expect(stateAfter).toBe(stateBefore);
  });

  it('resetLayout resets to initial state', () => {
    const { moveItem, resetLayout } = useFileSystem.getState();
    moveItem('about', { x: 999, y: 888 });

    resetLayout();

    const state = useFileSystem.getState();
    expect(state.activeItemId).toBeNull();
    expect(state.itemPositions).toEqual({});
  });

  it('resetLayout ensures all desktop items have defined positions and no undefined x/y', () => {
    const { createApplicationAlias, moveToTrash, resetLayout } =
      useFileSystem.getState();

    createApplicationAlias('puzzle');
    createApplicationAlias('modelViewer');
    moveToTrash('alias-puzzle');

    resetLayout();

    const state = useFileSystem.getState();
    const desktopItems = getChildItems(state.items, 'root');
    expect(desktopItems.length).toBeGreaterThan(0);
    for (const item of desktopItems) {
      expect(item.position).toBeDefined();
      expect(typeof item.position?.x).toBe('number');
      expect(typeof item.position?.y).toBe('number');
    }
  });

  it('cleanUpChildren fixes positions of children', () => {
    const { cleanUpChildren, getChildren } = useFileSystem.getState();
    const initialChildren = getChildren(null);

    cleanUpChildren(null);

    const cleanedChildren = useFileSystem.getState().getChildren(null);
    expect(cleanedChildren.length).toBe(initialChildren.length);
  });

  it('addGeneratedFile puts a media file on the desktop', () => {
    const { addGeneratedFile, deleteGeneratedFile } = useFileSystem.getState();
    addGeneratedFile({
      id: 'generated-file-test',
      name: 'dither.png',
      parentId: 'root',
      fileUrl: 'blob:test',
      openWithApp: 'dither-studio',
      createdAt: Date.now(),
    });

    const state = useFileSystem.getState();
    expect(state.items['generated-file-test']?.type).toBe('file');
    expect(
      state.items.root.type === 'folder' &&
        state.items.root.children.includes('generated-file-test'),
    ).toBe(true);

    deleteGeneratedFile('generated-file-test');
    expect(useFileSystem.getState().items['generated-file-test']).toBeUndefined();
  });

  it('addGeneratedFile can land a visitor strip in Contact', () => {
    const { addGeneratedFile, deleteGeneratedFile } = useFileSystem.getState();
    addGeneratedFile({
      id: 'generated-file-visitor',
      name: 'visitor-2026.png',
      parentId: 'contact',
      fileUrl: 'data:image/png;base64,aa',
      openWithApp: 'image-viewer',
      createdAt: Date.now(),
    });

    const state = useFileSystem.getState();
    const contact = state.items.contact;
    expect(state.items['generated-file-visitor']?.parentId).toBe('contact');
    expect(
      contact?.type === 'folder' &&
        contact.children.includes('generated-file-visitor'),
    ).toBe(true);

    deleteGeneratedFile('generated-file-visitor');
  });

  it('moves a generated file to trash and restores it to the desktop', () => {
    const { addGeneratedFile, moveToTrash, restoreFromTrash, deleteGeneratedFile } =
      useFileSystem.getState();
    addGeneratedFile({
      id: 'generated-file-trash-me',
      name: 'dither.png',
      parentId: 'root',
      fileUrl: 'blob:test',
      openWithApp: 'dither-studio',
      createdAt: Date.now(),
    });

    moveToTrash('generated-file-trash-me');

    let state = useFileSystem.getState();
    const trash = state.items.trash;
    expect(state.items['generated-file-trash-me']?.parentId).toBe('trash');
    expect(trash?.type === 'folder' && trash.children.includes('generated-file-trash-me')).toBe(true);
    expect(
      state.items.root.type === 'folder' &&
        state.items.root.children.includes('generated-file-trash-me'),
    ).toBe(false);
    expect(state.trashedItemIds).toContain('generated-file-trash-me');

    restoreFromTrash('generated-file-trash-me', { x: 40, y: 80 });

    state = useFileSystem.getState();
    expect(state.items['generated-file-trash-me']?.parentId).toBe('root');
    expect(
      state.items.root.type === 'folder' &&
        state.items.root.children.includes('generated-file-trash-me'),
    ).toBe(true);
    expect(state.trashedItemIds).not.toContain('generated-file-trash-me');

    deleteGeneratedFile('generated-file-trash-me');
  });

  it('empties trash by permanently deleting generated files', () => {
    const { addGeneratedFile, moveToTrash, emptyTrash } = useFileSystem.getState();
    addGeneratedFile({
      id: 'generated-file-empty-me',
      name: 'snap.png',
      parentId: 'root',
      fileUrl: 'blob:empty',
      createdAt: Date.now(),
    });
    moveToTrash('generated-file-empty-me');
    emptyTrash();

    const state = useFileSystem.getState();
    expect(state.items['generated-file-empty-me']).toBeUndefined();
    expect(state.items.trash?.type === 'folder' && state.items.trash.children).toEqual([]);
    expect(state.trashedItemIds).toEqual([]);
  });

  it('does not trash built-in desktop folders', () => {
    const { moveToTrash } = useFileSystem.getState();
    moveToTrash('about');

    const state = useFileSystem.getState();
    expect(state.items.about.parentId).toBe('root');
    expect(state.trashedItemIds).toEqual([]);
  });

  it('positions timeMachineHd on the right side with other system disks when revealed', () => {
    const { addExtraRootItem } = useFileSystem.getState();
    addExtraRootItem('timeMachineHd');

    const state = useFileSystem.getState();
    const mediaHd = state.items.mediaHd;
    const timeMachineHd = state.items.timeMachineHd;

    expect(timeMachineHd).toBeDefined();
    expect(mediaHd).toBeDefined();
    expect(timeMachineHd.position?.x).toBe(mediaHd.position?.x);
    expect(timeMachineHd.position!.y).toBeGreaterThan(mediaHd.position!.y);
  });

  it('creates an application alias on the desktop', () => {
    const { createApplicationAlias } = useFileSystem.getState();
    createApplicationAlias('puzzle');

    const state = useFileSystem.getState();
    const puzzleAlias = state.items['alias-puzzle'];
    expect(puzzleAlias).toBeDefined();
    expect(puzzleAlias?.type).toBe('alias');
    if (puzzleAlias?.type === 'alias') {
      expect(puzzleAlias.targetId).toBe('puzzle');
    }
    expect(puzzleAlias?.parentId).toBe('root');
    expect(
      state.items.root.type === 'folder' &&
        state.items.root.children.includes('alias-puzzle'),
    ).toBe(true);
    expect(state.activeItemId).toBe('alias-puzzle');
  });

  it('prevents creating duplicate aliases for the same application on desktop', () => {
    const { createApplicationAlias } = useFileSystem.getState();
    createApplicationAlias('puzzle');

    const stateBefore = useFileSystem.getState();
    const childrenCountBefore =
      stateBefore.items.root.type === 'folder'
        ? stateBefore.items.root.children.length
        : 0;

    createApplicationAlias('puzzle');

    const stateAfter = useFileSystem.getState();
    const childrenCountAfter =
      stateAfter.items.root.type === 'folder'
        ? stateAfter.items.root.children.length
        : 0;

    expect(childrenCountAfter).toBe(childrenCountBefore);
  });

  it('allows moving aliases to trash, restoring, and permanently deleting them on emptyTrash', () => {
    const { createApplicationAlias, moveToTrash, restoreFromTrash, emptyTrash } =
      useFileSystem.getState();

    createApplicationAlias('scrapbook');

    let state = useFileSystem.getState();
    expect(state.items['alias-scrapbook']).toBeDefined();
    expect(
      state.items.root.type === 'folder' &&
        state.items.root.children.includes('alias-scrapbook'),
    ).toBe(true);

    // Move to trash
    moveToTrash('alias-scrapbook');
    state = useFileSystem.getState();
    expect(state.items['alias-scrapbook']?.parentId).toBe('trash');
    expect(
      state.items.root.type === 'folder' &&
        state.items.root.children.includes('alias-scrapbook'),
    ).toBe(false);
    expect(
      state.items.trash.type === 'folder' &&
        state.items.trash.children.includes('alias-scrapbook'),
    ).toBe(true);

    // Restore from trash
    restoreFromTrash('alias-scrapbook', { x: 50, y: 50 });
    state = useFileSystem.getState();
    expect(state.items['alias-scrapbook']?.parentId).toBe('root');
    expect(
      state.items.root.type === 'folder' &&
        state.items.root.children.includes('alias-scrapbook'),
    ).toBe(true);

    // Move to trash again and empty
    moveToTrash('alias-scrapbook');
    emptyTrash();
    state = useFileSystem.getState();
    expect(state.items['alias-scrapbook']).toBeUndefined();
    expect(
      state.items.trash.type === 'folder' &&
        state.items.trash.children.includes('alias-scrapbook'),
    ).toBe(false);
  });
});

describe('getChildItems (standalone)', () => {
  const mockItems: Record<string, FileSystemItem> = {
    root: { id: 'root', name: 'Root', type: 'folder', parentId: null, children: ['a', 'b'] },
    a: { id: 'a', name: 'Item A', type: 'file', parentId: 'root', content: 'hello' },
    b: { id: 'b', name: 'Item B', type: 'folder', parentId: 'root', children: ['c'] },
    c: { id: 'c', name: 'Item C', type: 'file', parentId: 'b', content: 'world' },
    orphan: { id: 'orphan', name: 'Orphan', type: 'file', parentId: null, content: '' },
  };

  it('returns children by parent folder children array', () => {
    const children = getChildItems(mockItems, 'root');
    expect(children).toHaveLength(2);
    expect(children[0].id).toBe('a');
    expect(children[1].id).toBe('b');
  });

  it('returns nested folder children', () => {
    const children = getChildItems(mockItems, 'b');
    expect(children).toHaveLength(1);
    expect(children[0].id).toBe('c');
  });

  it('returns items with parentId === null when parent has no children array', () => {
    const items: Record<string, FileSystemItem> = {
      orphan: { id: 'orphan', name: 'Orphan', type: 'file', parentId: null, content: '' },
      other: { id: 'other', name: 'Other', type: 'file', parentId: 'root', content: '' },
    };
    const topLevel = getChildItems(items, null);
    expect(topLevel).toHaveLength(1);
    expect(topLevel[0].id).toBe('orphan');
  });

  it('returns empty array for non-existent parent', () => {
    const children = getChildItems(mockItems, 'nonexistent');
    expect(children).toEqual([]);
  });

  it('skips missing children', () => {
    const items: Record<string, FileSystemItem> = {
      root: { id: 'root', name: 'Root', type: 'folder', parentId: null, children: ['a', 'missing', 'b'] },
      a: { id: 'a', name: 'A', type: 'file', parentId: 'root', content: '' },
      b: { id: 'b', name: 'B', type: 'file', parentId: 'root', content: '' },
    };
    const children = getChildItems(items, 'root');
    expect(children).toHaveLength(2);
  });

  it('handles system type parent like folder', () => {
    const items: Record<string, FileSystemItem> = {
      disk: { id: 'disk', name: 'Disk', type: 'system', parentId: null, systemType: 'disk', children: ['file1'] },
      file1: { id: 'file1', name: 'File 1', type: 'file', parentId: 'disk', content: '' },
    };
    const children = getChildItems(items, 'disk');
    expect(children).toHaveLength(1);
    expect(children[0].id).toBe('file1');
  });
});
