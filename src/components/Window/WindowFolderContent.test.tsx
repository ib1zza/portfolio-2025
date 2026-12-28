import { render, screen } from '@testing-library/react';
import { expect, test, describe, vi } from 'vitest';

import type { FileSystemItem } from '../../store/useFileSystem';
import { getCleanWindowPosition } from '../../store/fileSystem/layout';

vi.mock('../../store/useFileSystem', () => ({
  useFileSystem: (selector: (s: { items: Record<string, FileSystemItem> }) => unknown) =>
    selector({
      items: {
        ditherStudio: {
          id: 'ditherStudio',
          name: 'Dither Studio',
          type: 'app',
          parentId: 'applications',
          app: 'dither-studio',
        },
      },
    }),
}));

vi.mock('../Folder', () => ({
  default: ({
    id,
    name,
    icon,
    position,
  }: {
    id: string;
    name: string;
    icon?: string;
    position?: { x: number; y: number };
  }) => (
    <div
      data-testid="folder-item"
      data-id={id}
      data-name={name}
      data-icon={icon}
      data-x={position?.x}
      data-y={position?.y}
    >
      {name}
    </div>
  ),
}));

import { WindowFolderContent } from './WindowFolderContent';

const constraintRef = { current: document.createElement('div') };

function makeItem(
  overrides: Partial<FileSystemItem> & { id: string; name: string; type: FileSystemItem['type'] },
): FileSystemItem {
  return overrides as FileSystemItem;
}

describe('WindowFolderContent', () => {
  test('keeps an application at the saved origin when another app occupies its default slot', () => {
    const secondSlot = getCleanWindowPosition(1);
    const items = [
      makeItem({ id: 'finderHeights', name: 'Finder Heights', type: 'app', position: secondSlot }),
      makeItem({ id: 'iconPainter', name: 'Icon Painter', type: 'app', position: { x: 0, y: 0 } }),
    ];
    render(<WindowFolderContent childItems={items} parentWindowId="applications" constraintRef={constraintRef} />);

    expect(screen.getByText('Icon Painter')).toHaveAttribute('data-x', '0');
    expect(screen.getByText('Icon Painter')).toHaveAttribute('data-y', '0');
    expect(screen.getByText('Finder Heights')).toHaveAttribute('data-x', String(secondSlot.x));
    expect(screen.getByText('Finder Heights')).toHaveAttribute('data-y', String(secondSlot.y));
  });

  test('renders folder type items', () => {
    const items: FileSystemItem[] = [
      makeItem({ id: 'docs', name: 'Documents', type: 'folder' }),
    ];

    render(
      <WindowFolderContent
        childItems={items}
        parentWindowId="win1"
        constraintRef={constraintRef}
      />,
    );

    const el = screen.getByTestId('folder-item');
    expect(el).toHaveAttribute('data-id', 'docs');
  });

  test('renders system type items with disk icon', () => {
    const items = [
      makeItem({ id: 'hd', name: 'HD', type: 'system' }),
    ];

    render(
      <WindowFolderContent
        childItems={items}
        parentWindowId="win1"
        constraintRef={constraintRef}
      />,
    );

    const el = screen.getByTestId('folder-item');
    expect(el).toHaveAttribute('data-icon', 'disk');
  });

  test('renders file type items', () => {
    const items = [
      makeItem({
        id: 'readme',
        name: 'readme.txt',
        type: 'file',
        content: 'hello',
      }),
    ];

    render(
      <WindowFolderContent
        childItems={items}
        parentWindowId="win1"
        constraintRef={constraintRef}
      />,
    );

    expect(screen.getByTestId('folder-item')).toHaveAttribute('data-icon', 'file');
  });

  test('renders audio file with file-audio icon', () => {
    const items = [
      makeItem({
        id: 'song',
        name: 'song.mp3',
        type: 'file',
        content: '',
        fileUrl: 'song.mp3',
      }),
    ];

    render(
      <WindowFolderContent
        childItems={items}
        parentWindowId="win1"
        constraintRef={constraintRef}
      />,
    );

    expect(screen.getByTestId('folder-item')).toHaveAttribute('data-icon', 'file-audio');
  });

  test('renders link type items', () => {
    const items = [
      makeItem({
        id: 'gh',
        name: 'GitHub',
        type: 'link',
        href: 'https://github.com',
        icon: 'github',
      }),
    ];

    render(
      <WindowFolderContent
        childItems={items}
        parentWindowId="win1"
        constraintRef={constraintRef}
      />,
    );

    expect(screen.getByTestId('folder-item')).toHaveAttribute('data-icon', 'github');
  });

  test('renders app type items', () => {
    const items = [
      makeItem({
        id: 'iconPainter',
        name: 'Icon Painter',
        type: 'app',
        app: 'icon-painter',
      }),
    ];

    render(
      <WindowFolderContent
        childItems={items}
        parentWindowId="win1"
        constraintRef={constraintRef}
      />,
    );

    expect(screen.getByTestId('folder-item')).toHaveAttribute(
      'data-icon',
      'app-iconPainter',
    );
  });

  test('renders alias type items', () => {
    const items = [
      makeItem({
        id: 'alias-ditherStudio',
        name: 'Dither Studio',
        type: 'alias',
        targetId: 'ditherStudio',
      }),
    ];

    render(
      <WindowFolderContent
        childItems={items}
        parentWindowId="win1"
        constraintRef={constraintRef}
      />,
    );

    expect(screen.getByTestId('folder-item')).toHaveAttribute(
      'data-icon',
      'app-ditherStudio',
    );
  });

  test('renders trash items in a distinct grid layout without overlapping at 0,0', () => {
    const items = [
      makeItem({ id: 'item1', name: 'File 1', type: 'file', position: { x: 0, y: 0 } }),
      makeItem({ id: 'item2', name: 'File 2', type: 'file', position: { x: 0, y: 0 } }),
      makeItem({ id: 'item3', name: 'File 3', type: 'file' }),
    ];

    render(
      <WindowFolderContent
        childItems={items}
        parentWindowId="trash"
        constraintRef={constraintRef}
      />,
    );

    const elements = screen.getAllByTestId('folder-item');
    expect(elements).toHaveLength(3);

    const positions = elements.map((el) => ({
      x: Number(el.getAttribute('data-x')),
      y: Number(el.getAttribute('data-y')),
    }));

    // Ensure positions are distinct and not overlapping at (0, 0)
    for (const pos of positions) {
      expect(pos.x).toBeGreaterThan(0);
      expect(pos.y).toBeGreaterThan(0);
    }
    expect(positions[0].x).not.toBe(positions[1].x);
  });

  test('renders scroll spacer to provide padding after the bottom-most item', () => {
    const items = [
      makeItem({ id: 'file1', name: 'File 1', type: 'file', position: { x: 20, y: 30 } }),
    ];

    const { container } = render(
      <WindowFolderContent
        childItems={items}
        parentWindowId="win1"
        constraintRef={constraintRef}
      />,
    );

    const spacer = container.querySelector('[data-scroll-spacer="true"]');
    expect(spacer).toBeInTheDocument();
    // Top of spacer should be greater than the item's y position (30 + height + padding)
    const top = parseFloat((spacer as HTMLElement).style.top);
    expect(top).toBeGreaterThan(30);
  });
});
