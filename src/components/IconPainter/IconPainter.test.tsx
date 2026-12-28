import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, test, describe, vi, beforeEach } from 'vitest';

const localStorageMock = (() => {
  let store: Record<string, string> = {};
  return {
    getItem: vi.fn((key: string) => store[key] ?? null),
    setItem: vi.fn((key: string, value: string) => { store[key] = value; }),
    removeItem: vi.fn((key: string) => { delete store[key]; }),
    clear: vi.fn(() => { store = {}; }),
    key: vi.fn(() => null),
    get length() { return Object.keys(store).length; },
  };
})();

Object.defineProperty(window, 'localStorage', { value: localStorageMock, configurable: true });
Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: vi.fn().mockReturnValue({ matches: false }),
});

vi.mock('../../store/useFileSystem', () => ({
  useFileSystem: (selector: (state: Record<string, unknown>) => unknown) =>
    selector({
      upsertSavedIconItem: vi.fn(),
      items: {},
      setActive: vi.fn(),
      cleanUpChildren: vi.fn(),
      resetLayout: vi.fn(),
      removeActive: vi.fn(),
    }),
}));

vi.mock('../../utils/storage', () => ({
  readVersionedStorage: vi.fn((_key: string, _version: number, fallback: unknown) => fallback),
  writeVersionedStorage: vi.fn(),
}));

vi.mock('./iconPainterDesktop', () => ({
  readSavedIcon: vi.fn(() => undefined),
  saveIconToDesktop: vi.fn(() => ({ id: 'test-id', name: 'Test Icon', pixels: [], updatedAt: Date.now() })),
  deleteSavedIcon: vi.fn(),
}));

import { IconPainter } from './IconPainter';
import { Flipbook } from './Flipbook';
import { createBlankPixels } from './helpers';
import { useMenuStore } from '../../store/useMenuStore';
import { writeVersionedStorage } from '../../utils/storage';

const getContextMock = () => ({
  fillStyle: '',
  fillRect: vi.fn(),
  imageSmoothingEnabled: false,
});

describe('IconPainter', () => {
  beforeEach(() => {
    localStorageMock.clear();
    vi.clearAllMocks();
    HTMLCanvasElement.prototype.getContext = vi.fn(() => getContextMock()) as never;
  });

  test('renders without crashing', () => {
    render(<IconPainter />);
    expect(screen.getByLabelText('Icon canvas')).toBeInTheDocument();
  });

  test('renders canvas element', () => {
    render(<IconPainter />);
    const canvas = screen.getByLabelText('Icon canvas');
    expect(canvas).toBeInTheDocument();
  });

  test('renders tool buttons', () => {
    render(<IconPainter />);
    expect(screen.getByText('pencil')).toBeInTheDocument();
    expect(screen.getByText('eraser')).toBeInTheDocument();
    expect(screen.getByText('fill')).toBeInTheDocument();
  });

  test('renders edit buttons', () => {
    render(<IconPainter />);
    expect(screen.getByText('undo')).toBeInTheDocument();
    expect(screen.getByText('redo')).toBeInTheDocument();
    expect(screen.getByText('grid')).toBeInTheDocument();
    expect(screen.getByText('clear')).toBeInTheDocument();
    expect(screen.getByText('invert')).toBeInTheDocument();
  });

  test('renders export controls', () => {
    render(<IconPainter />);
    expect(screen.getByText('export')).toBeInTheDocument();
    expect(screen.getByText('save desktop')).toBeInTheDocument();
    expect(screen.getByText('save as')).toBeInTheDocument();
  });

  test('switches tool on button click', async () => {
    const user = userEvent.setup();
    render(<IconPainter />);

    const eraserBtn = screen.getByText('eraser');
    await user.click(eraserBtn);

    expect(eraserBtn).toBeInTheDocument();
  });

  test('undo and redo buttons are disabled when no history', () => {
    render(<IconPainter />);
    const undoBtn = screen.getByText('undo').closest('button');
    const redoBtn = screen.getByText('redo').closest('button');
    expect(undoBtn).toBeDisabled();
    expect(redoBtn).toBeDisabled();
  });

  test('undo and redo restore each icon stroke in order and discard a replaced branch', () => {
    render(<IconPainter />);
    const area = screen.getByLabelText('Icon canvas').parentElement!;
    area.setPointerCapture = vi.fn();
    vi.spyOn(area, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 256, 256));
    const draw = (x: number) => {
      fireEvent.pointerDown(area, { pointerId: 1, clientX: x, clientY: 4, buttons: 1 });
      fireEvent.pointerUp(area, { pointerId: 1, clientX: x, clientY: 4 });
    };
    const undo = screen.getByText('undo').closest('button')!;
    const redo = screen.getByText('redo').closest('button')!;
    const check = (count: number) => {
      expect(screen.getByText(/pixels on/)).toHaveTextContent(`${count} pixels on`);
    };
    draw(4);
    check(1);
    fireEvent.click(undo);
    check(0);
    fireEvent.click(redo);
    check(1);
    draw(20);
    check(2);
    fireEvent.click(undo);
    check(1);
    fireEvent.click(undo);
    check(0);
    expect(undo).toBeDisabled();
    fireEvent.click(redo);
    check(1);
    fireEvent.click(redo);
    check(2);
    expect(redo).toBeDisabled();
    fireEvent.click(undo);
    check(1);
    draw(36);
    check(2);
    expect(redo).toBeDisabled();
    const expected = createBlankPixels();
    expected[0] = expected[4] = true;
    expect(vi.mocked(writeVersionedStorage).mock.lastCall?.[2]).toEqual(expected);
  });

  test('shows pixel count', () => {
    render(<IconPainter />);
    expect(screen.getByText('0 pixels on')).toBeInTheDocument();
  });

  test('displays preview canvases', () => {
    render(<IconPainter />);
    expect(screen.getByText('128px')).toBeInTheDocument();
    expect(screen.getByText('64px')).toBeInTheDocument();
    expect(screen.getByText('32px')).toBeInTheDocument();
  });

  test('keeps the original icon, film and editable example separate across switches', () => {
    render(<IconPainter />);
    const click = (name: string) => fireEvent.click(screen.getByText(name));
    click('invert');
    expect(screen.getByText('1024 pixels on')).toBeInTheDocument();
    vi.mocked(writeVersionedStorage).mockClear();
    click('Flipbook');
    expect(screen.getByText('Play').closest('button')).toBeDisabled();
    expect(screen.getByText('Save GIF').closest('button')).toBeDisabled();
    click('Duplicate');
    click('clear');
    click('Onion skin');
    click('Try Bloom');
    expect(screen.getByText('Bloom · 1 / 8')).toBeInTheDocument();
    click('Delete');
    click('My flipbook');
    expect(screen.getByText('Flipbook · 2 / 2')).toBeInTheDocument();
    click('Back to icon');
    expect(screen.getByText('1024 pixels on')).toBeInTheDocument();
    expect(writeVersionedStorage).not.toHaveBeenCalled();
    click('Flipbook');
    expect(screen.getByText('Onion skin').closest('button')).toHaveAttribute('aria-pressed', 'true');
    click('undo');
    expect(screen.getByText('Flipbook · 2 / 2')).toBeInTheDocument();
    click('undo');
    expect(screen.getByText('Flipbook · 1 / 1')).toBeInTheDocument();
    click('Try Bloom');
    expect(screen.getByText('Bloom · 1 / 7')).toBeInTheDocument();
  });

  test('draws with the keyboard and navigates frames without moving the canvas cursor', () => {
    render(<IconPainter />);
    fireEvent.click(screen.getByText('Flipbook'));
    const canvas = screen.getByLabelText(/^Frame canvas/);
    fireEvent.keyDown(canvas, { key: 'ArrowRight' });
    expect(canvas).toHaveAccessibleName(/Column 2, row 1/);
    fireEvent.keyDown(canvas, { key: ' ' });
    expect(screen.getByText('undo').closest('button')).toBeEnabled();
    fireEvent.keyDown(canvas, { key: 'z', ctrlKey: true });
    expect(screen.getByText('redo').closest('button')).toBeEnabled();
    fireEvent.keyDown(canvas, { key: 'z', metaKey: true, shiftKey: true });
    expect(screen.getByText('redo').closest('button')).toBeDisabled();
    fireEvent.click(screen.getByText('New frame'));
    fireEvent.keyDown(screen.getByLabelText('Frame 2'), { key: 'ArrowLeft' });
    expect(screen.getByLabelText('Frame 1')).toHaveFocus();
    expect(canvas).toHaveAccessibleName(/Column 2, row 1/);
  });

  test('reveals the canvas in this window and keeps keyboard focus on the sample switch', async () => {
    const user = userEvent.setup();
    render(
      <>
        <div data-window-scroll="" data-testid="other" />
        <div data-window-scroll="" data-testid="viewport"><IconPainter /></div>
      </>,
    );
    const viewport = screen.getByTestId('viewport');
    const other = screen.getByTestId('other');
    viewport.scrollTop = 455;
    other.scrollTop = 120;
    await user.click(screen.getByText('Flipbook'));
    expect(viewport.scrollTop).toBe(0);
    await user.tab();
    const toggle = screen.getByText('Try Bloom').closest('button');
    expect(toggle).toHaveFocus();
    viewport.scrollTop = 783;
    await user.keyboard('{Enter}');
    expect(viewport.scrollTop).toBe(0);
    expect(screen.getByText('My flipbook').closest('button')).toHaveFocus();
    viewport.scrollTop = 123;
    fireEvent.click(screen.getByText('Duplicate'));
    expect(viewport.scrollTop).toBe(123);
    fireEvent.click(screen.getByText('My flipbook'));
    expect(viewport.scrollTop).toBe(0);
    expect(other.scrollTop).toBe(120);
  });

  test('finishes the icon stroke when Enter opens Flipbook before pointerup', async () => {
    vi.useFakeTimers({ toFake: ['requestAnimationFrame', 'cancelAnimationFrame'] });
    try {
      const user = userEvent.setup();
      const iconCanvas = () => {
        const area = screen.getByLabelText('Icon canvas').parentElement!;
        area.setPointerCapture = vi.fn();
        vi.spyOn(area, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 256, 256));
        return area;
      };
      render(<IconPainter />);
      fireEvent.click(screen.getByText('Flipbook'));
      fireEvent.click(screen.getByText('Back to icon'));
      expect(screen.getByText('Flipbook').closest('button')).toHaveFocus();
      fireEvent.pointerDown(iconCanvas(), { pointerId: 1, clientX: 4, clientY: 4, buttons: 1 });
      expect(vi.getTimerCount()).toBe(1);
      await user.keyboard('{Enter}');
      expect(vi.getTimerCount()).toBe(0);
      fireEvent.pointerUp(screen.getByLabelText(/^Frame canvas/), { pointerId: 1 });
      fireEvent.click(screen.getByText('Back to icon'));
      act(() => vi.advanceTimersToNextFrame());
      expect(screen.getByText('1 pixels on')).toBeInTheDocument();
      vi.mocked(writeVersionedStorage).mockClear();
      fireEvent.pointerMove(iconCanvas(), { pointerId: 1, clientX: 228, clientY: 4, buttons: 0 });
      act(() => vi.advanceTimersToNextFrame());
      expect(screen.getByText(/pixels on/)).toHaveTextContent('1 pixels on');
      expect(writeVersionedStorage).not.toHaveBeenCalled();
      fireEvent.click(screen.getByText('undo'));
      expect(screen.getByText('0 pixels on')).toBeInTheDocument();
      expect(screen.getByText('undo').closest('button')).toBeDisabled();
    } finally {
      vi.useRealTimers();
    }
  });

  test('finishes the frame stroke when Enter returns to the icon before pointerup', async () => {
    const user = userEvent.setup();
    const pen = getContextMock();
    HTMLCanvasElement.prototype.getContext = vi.fn(() => pen) as never;
    render(<IconPainter />);
    fireEvent.click(screen.getByText('Flipbook'));
    const canvas = screen.getByLabelText(/^Frame canvas/);
    canvas.setPointerCapture = vi.fn();
    vi.spyOn(canvas, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 256, 256));
    screen.getByText('Back to icon').closest('button')!.focus();
    fireEvent.pointerDown(canvas, { pointerId: 1, clientX: 4, clientY: 4, buttons: 1 });
    await user.keyboard('{Enter}');
    fireEvent.pointerUp(screen.getByLabelText('Icon canvas'), { pointerId: 1 });
    expect(screen.getByText('0 pixels on')).toBeInTheDocument();
    pen.fillRect.mockClear();
    fireEvent.click(screen.getByText('Flipbook'));
    expect(pen.fillRect).toHaveBeenCalledWith(0, 0, 8, 8);
    expect(screen.getByText('undo').closest('button')).toBeEnabled();
    fireEvent.click(screen.getByText('undo'));
    expect(screen.getByText('undo').closest('button')).toBeDisabled();
    expect(screen.getByText('redo').closest('button')).toBeEnabled();
  });

  test('keeps a pointer stroke in one undo step and shows the previous frame only on the editor', () => {
    const pen = getContextMock();
    const thumbnails = getContextMock();
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement) {
      return this.width === 256 ? pen : thumbnails;
    } as never;
    render(<IconPainter />);
    fireEvent.click(screen.getByText('Flipbook'));
    const canvas = screen.getByLabelText(/^Frame canvas/);
    canvas.setPointerCapture = vi.fn();
    vi.spyOn(canvas, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 256, 256));
    fireEvent.pointerDown(canvas, { pointerId: 1, clientX: 4, clientY: 4, button: 0 });
    fireEvent.pointerMove(canvas, { pointerId: 1, clientX: 20, clientY: 4 });
    fireEvent.pointerUp(canvas, { pointerId: 1, clientX: 36, clientY: 4 });
    expect(pen.fillRect).toHaveBeenCalledWith(32, 0, 8, 8);
    fireEvent.click(screen.getByText('undo'));
    expect(screen.getByText('undo').closest('button')).toBeDisabled();
    fireEvent.click(screen.getByText('redo'));
    fireEvent.click(screen.getByText('New frame'));
    pen.fillRect.mockClear();
    fireEvent.click(screen.getByText('Onion skin'));
    expect(pen.fillRect).toHaveBeenCalledWith(32, 0, 2, 2);
    expect(thumbnails.fillRect).not.toHaveBeenCalledWith(32, 0, 2, 2);
    pen.fillRect.mockClear();
    fireEvent.click(screen.getByText('Play'));
    expect(pen.fillRect).not.toHaveBeenCalledWith(32, 0, 2, 2);
  });

  test('an inactive window releases the app menu and pauses its timer', () => {
    vi.useFakeTimers();
    try {
      const props = { icon: createBlankPixels(), onBack: vi.fn() };
      const { rerender } = render(<Flipbook {...props} focused />);
      fireEvent.click(screen.getByText('Try Bloom'));
      fireEvent.click(screen.getByText('Play'));
      expect(useMenuStore.getState().customTabs[0].title).toBe('Flipbook');
      rerender(<Flipbook {...props} focused={false} />);
      expect(useMenuStore.getState().customTabs).toEqual([]);
      act(() => vi.advanceTimersByTime(600));
      expect(screen.getByLabelText('Frame 1')).toHaveAttribute('aria-pressed', 'true');
      rerender(<Flipbook {...props} focused />);
      act(() => vi.advanceTimersByTime(200));
      expect(screen.getByLabelText('Frame 2')).toHaveAttribute('aria-pressed', 'true');
    } finally {
      vi.useRealTimers();
    }
  });

  test('previews at the chosen speed, loops and stops without changing the selection', () => {
    vi.useFakeTimers();
    try {
      render(<IconPainter />);
      fireEvent.click(screen.getByText('Flipbook'));
      fireEvent.click(screen.getByText('Try Bloom'));
      fireEvent.click(screen.getByText('5 fps'));
      fireEvent.click(screen.getByText('2 fps'));
      fireEvent.click(screen.getByText('Play'));
      expect(screen.getByText('Delete').closest('button')).toBeDisabled();
      act(() => vi.advanceTimersByTime(499));
      expect(screen.getByLabelText('Frame 1')).toHaveAttribute('aria-pressed', 'true');
      act(() => vi.advanceTimersByTime(1));
      expect(screen.getByLabelText('Frame 2')).toHaveAttribute('aria-pressed', 'true');
      act(() => vi.advanceTimersByTime(3500));
      expect(screen.getByLabelText('Frame 1')).toHaveAttribute('aria-pressed', 'true');
      act(() => vi.advanceTimersByTime(500));
      fireEvent.keyDown(screen.getByText('Stop'), { key: 'Escape' });
      expect(screen.getByLabelText('Frame 1')).toHaveAttribute('aria-pressed', 'true');
      expect(screen.getByText('Delete').closest('button')).toBeEnabled();
    } finally {
      vi.useRealTimers();
    }
  });
});
