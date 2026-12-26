import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, test, describe, vi, beforeEach, afterEach } from 'vitest';
import { useWindowManager } from '../../store/useWindowManager';
import { useScrapbook } from '../../features/scrapbook/useScrapbook';
import { MAX_SCRAPBOOK_CLIPS } from '../../features/scrapbook/scrapbookImage';

Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: vi.fn().mockReturnValue({ matches: false }),
});

vi.mock('../../store/useFileSystem', () => ({
  useFileSystem: (selector: (state: Record<string, unknown>) => unknown) =>
    selector({
      upsertSavedIconItem: vi.fn(),
      items: { scrapbook: { id: 'scrapbook', name: 'Scrapbook', type: 'app', app: 'scrapbook' } },
      removeActive: vi.fn(),
      setActive: vi.fn(),
      cleanUpChildren: vi.fn(),
      resetLayout: vi.fn(),
    }),
}));

vi.mock('./ditherCanvas', () => ({
  drawDitheredImage: vi.fn(),
}));

vi.mock('./ditherExport', () => ({
  downloadText: vi.fn(),
  getSvgFromCanvas: vi.fn(() => '<svg></svg>'),
}));

vi.mock('../IconPainter/iconPainterDesktop', () => ({
  saveIconToDesktop: vi.fn(() => ({ id: 'test-icon', name: 'Icon', pixels: [], updatedAt: Date.now() })),
}));

import { DitherStudio } from './DitherStudio';

describe('DitherStudio', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    useWindowManager.setState(useWindowManager.getInitialState(), true);
    useScrapbook.setState(useScrapbook.getInitialState(), true);
  });

  function mockImageUpload() {
    vi.stubGlobal('Image', class {
      onload?: () => void;
      set src(_url: string) { this.onload?.(); }
    });
    vi.stubGlobal('URL', class extends URL {
      static createObjectURL = () => 'blob:test-image';
      static revokeObjectURL = vi.fn();
    });
  }

  test('releases failed uploads and lets the user reopen the same file', async () => {
    const user = userEvent.setup();
    mockImageUpload();
    const validImage = Image;
    vi.stubGlobal('Image', class {
      onerror?: () => void;
      set src(_url: string) { this.onerror?.(); }
    });
    const { container } = render(<DitherStudio />);
    const input = container.querySelector<HTMLInputElement>('input[type=file]')!;
    const file = new File(['image'], 'print.jpg', { type: 'image/jpeg' });
    await user.upload(input, file);
    expect(screen.getByRole('alert')).toHaveTextContent('Could not open');
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:test-image');
    vi.stubGlobal('Image', validImage);
    await user.upload(input, file);
    expect(screen.queryByRole('alert')).toBeNull();
    expect(screen.getByText('clear').closest('button')).toBeEnabled();
    await user.click(screen.getByText('clear'));
    await user.upload(input, file);
    expect(screen.getByText('clear').closest('button')).toBeEnabled();
  });

  test('keeps all clips when Scrapbook is full', async () => {
    const user = userEvent.setup();
    mockImageUpload();
    const clips = Array.from({ length: MAX_SCRAPBOOK_CLIPS }, (_, i) => ({
      id: String(i), name: 'Print', dataUrl: 'data:image/png;base64,abc', createdAt: i,
    }));
    useScrapbook.setState({ clips });
    const { container } = render(<DitherStudio />);
    await user.upload(container.querySelector<HTMLInputElement>('input[type=file]')!, new File(['image'], 'print.jpg', { type: 'image/jpeg' }));
    await user.click(screen.getByText('Copy to Scrapbook'));
    expect(screen.getByRole('alert')).toHaveTextContent('Scrapbook is full');
    expect(useScrapbook.getState().clips).toBe(clips);
  });

  test('keeps the image on failure and opens Scrapbook on the new clip after retry', async () => {
    const user = userEvent.setup();
    mockImageUpload();
    vi.spyOn(HTMLCanvasElement.prototype, 'toDataURL').mockReturnValue('data:image/png;base64,abc');
    vi.spyOn(useScrapbook.getState(), 'addFromSource').mockRejectedValueOnce(new Error('Canvas failed'));
    useWindowManager.setState({ focusedWindowId: 'dither-studio' });
    const { container } = render(<DitherStudio windowId="dither-studio" />);
    const copy = screen.getByText('Copy to Scrapbook').closest('button')!;
    expect(copy).toBeDisabled();
    await user.upload(container.querySelector<HTMLInputElement>('input[type=file]')!, new File(['image'], 'print.jpg', { type: 'image/jpeg' }));
    await user.click(copy);
    expect(await screen.findByRole('alert')).toHaveTextContent('Try again');
    expect(useWindowManager.getState().windows.scrapbook).toBeUndefined();
    await user.click(copy);
    expect(screen.queryByRole('alert')).toBeNull();
    const { clips, index } = useScrapbook.getState();
    expect(clips[index].name).toBe('print.png');
    expect(useWindowManager.getState().focusedWindowId).toBe('scrapbook');
    expect(useWindowManager.getState().windows.scrapbook.windowVariant).toBe('plain');
  });

  test('renders without crashing', () => {
    render(<DitherStudio />);
    expect(screen.getByText('Mode:')).toBeInTheDocument();
  });

  test('renders canvas element', () => {
    const { container } = render(<DitherStudio />);
    const canvas = container.querySelector('canvas');
    expect(canvas).toBeInTheDocument();
  });

  test('renders mode selector', () => {
    render(<DitherStudio />);
    expect(screen.getByText('Mode:')).toBeInTheDocument();
  });

  test('renders size selector', () => {
    render(<DitherStudio />);
    expect(screen.getByText('Size:')).toBeInTheDocument();
  });

  test('renders open button for file loading', () => {
    render(<DitherStudio />);
    expect(screen.getByText('open')).toBeInTheDocument();
  });

  test('renders clear button', () => {
    render(<DitherStudio />);
    expect(screen.getByText('clear')).toBeInTheDocument();
  });

  test('renders invert toggle', () => {
    render(<DitherStudio />);
    expect(screen.getByText('invert')).toBeInTheDocument();
  });

  test('renders export button', () => {
    render(<DitherStudio />);
    expect(screen.getByText('export')).toBeInTheDocument();
  });

  test('renders copy button', () => {
    render(<DitherStudio />);
    expect(screen.getByText('copy')).toBeInTheDocument();
  });

  test('renders save as icon button', () => {
    render(<DitherStudio />);
    expect(screen.getByText('save as icon')).toBeInTheDocument();
  });

  test('export button is disabled when no image loaded', () => {
    render(<DitherStudio />);
    const exportBtn = screen.getByText('export').closest('button');
    expect(exportBtn).toBeDisabled();
  });

  test('clear button is disabled when no image loaded', () => {
    render(<DitherStudio />);
    const clearBtn = screen.getByText('clear').closest('button');
    expect(clearBtn).toBeDisabled();
  });

  test('renders threshold slider', () => {
    render(<DitherStudio />);
    expect(screen.getByLabelText('Threshold')).toBeInTheDocument();
  });

  test('renders contrast slider', () => {
    render(<DitherStudio />);
    expect(screen.getByLabelText('Contrast')).toBeInTheDocument();
  });

  test('renders save and copy settings actions', () => {
    render(<DitherStudio />);
    expect(screen.getByText('save settings')).toBeInTheDocument();
    expect(screen.getByText('copy settings')).toBeInTheDocument();
  });
});
