import { render, screen, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, test, describe, vi, beforeEach } from 'vitest';
import { Terminal } from './Terminal';

const requestExitExperience = vi.hoisted(() => vi.fn(() => true));

// Mock zustand stores
vi.mock('../../store/useFileSystem', () => ({
  useFileSystem: (selector: (state: Record<string, unknown>) => unknown) =>
    selector({
      items: {
        root: {
          id: 'root',
          name: 'root',
          type: 'folder',
          parentId: null,
          children: ['legacy', 'file1'],
        },
        legacy: {
          id: 'legacy',
          name: 'readme-старый.txt',
          type: 'file',
          parentId: 'root',
        },
        file1: {
          id: 'file1',
          name: 'readme.txt',
          type: 'file',
          parentId: 'root',
          content: 'Hello World',
        },
      },
    }),
}));

vi.mock('../../store/useWindowManager', () => ({
  useWindowManager: (selector: (state: Record<string, unknown>) => unknown) =>
    selector({
      openWindow: vi.fn(),
      focusedWindowId: 'test-terminal',
      unfocusAll: vi.fn(),
    }),
}));

vi.mock('../../hooks/useHaptics', () => ({
  useHaptics: () => ({
    uiClick: vi.fn(),
    siteLoaded: vi.fn(),
  }),
}));

vi.mock('../../features/easter-eggs/useEasterEggProgress', () => ({
  useEasterEggProgress: () => ({
    markFound: vi.fn(),
  }),
}));

vi.mock('../../features/easter-eggs/EasterEggContext', () => ({
  useEasterEggs: () => ({
    requestExitExperience,
  }),
}));

describe('Terminal', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  test('loading a background terminal leaves keyboard focus in the active app', async () => {
    const user = userEvent.setup();
    render(<input aria-label="Active app" />);
    const active = screen.getByLabelText('Active app');
    active.focus();
    render(<Terminal windowId="background-terminal" />);
    await user.keyboard('b');
    expect(active).toHaveValue('b');
    expect(active).toHaveFocus();
  });

  test('renders terminal with system welcome message and prompt', () => {
    render(<Terminal windowId="test-terminal" />);
    
    // Should render welcome title
    expect(screen.getByText(/Macintosh System/i)).toBeInTheDocument();
    // Should render default prompt
    expect(screen.getByText(/macintosh:\/ >/i)).toBeInTheDocument();
  });

  test('rejects mixed commands and preserves selection, shortcuts and history', async () => {
    const user = userEvent.setup();
    render(<Terminal windowId="test-terminal" />);
    const input = screen.getByRole<HTMLInputElement>('textbox');
    await user.keyboard('help{Control>}a{/Control}');
    await user.keyboard('я');
    await user.paste('eжxit');
    expect(input).toHaveValue('help');
    expect(input.selectionStart).toBe(0);
    expect(input.selectionEnd).toBe(4);
    await user.keyboard('{Enter}{ArrowUp}');
    expect(input).toHaveValue('help');
    expect(requestExitExperience).not.toHaveBeenCalled();
    await user.keyboard('{ArrowDown}');
    expect(input).toHaveValue('');
  });

  test('completes commands and skips non-Latin file names without altering them', async () => {
    const user = userEvent.setup();
    render(<Terminal windowId="test-terminal" />);
    const input = screen.getByRole('textbox');
    await user.keyboard('ca{Tab}rea{Tab}');
    expect(input).toHaveValue('cat readme.txt');
  });

  test('does not execute a command when Enter confirms IME composition', () => {
    render(<Terminal windowId="test-terminal" />);
    const input = screen.getByRole('textbox');
    fireEvent.change(input, { target: { value: 'exit' } });
    fireEvent.keyDown(input, { key: 'Enter', isComposing: true });
    expect(requestExitExperience).not.toHaveBeenCalled();
    expect(input).toHaveValue('exit');
  });

  test('executes help command', () => {
    render(<Terminal windowId="test-terminal" />);
    const input = screen.getByRole('textbox');
    
    fireEvent.change(input, { target: { value: 'help' } });
    fireEvent.keyDown(input, { key: 'Enter', code: 'Enter' });
    
    // Command output should be rendered
    expect(screen.getByText(/List directory contents/i)).toBeInTheDocument();
  });

  test('executes about command', () => {
    render(<Terminal windowId="test-terminal" />);
    const input = screen.getByRole('textbox');
    
    fireEvent.change(input, { target: { value: 'about' } });
    fireEvent.keyDown(input, { key: 'Enter', code: 'Enter' });
    
    expect(screen.getByText(/Processor: Motorola MC68040 @ 33 MHz/i)).toBeInTheDocument();
  });

  test('executes cls/clear command', () => {
    render(<Terminal windowId="test-terminal" />);
    const input = screen.getByRole('textbox');
    
    // Run a command to generate output first
    fireEvent.change(input, { target: { value: 'help' } });
    fireEvent.keyDown(input, { key: 'Enter', code: 'Enter' });
    expect(screen.getByText(/List directory contents/i)).toBeInTheDocument();
    
    // Clear screen
    fireEvent.change(input, { target: { value: 'clear' } });
    fireEvent.keyDown(input, { key: 'Enter', code: 'Enter' });
    
    // Output should be removed
    expect(screen.queryByText(/List directory contents/i)).not.toBeInTheDocument();
  });

  test('shows exit and logout in help command output', () => {
    render(<Terminal windowId="test-terminal" />);
    const input = screen.getByRole('textbox');

    fireEvent.change(input, { target: { value: 'help' } });
    fireEvent.keyDown(input, { key: 'Enter', code: 'Enter' });

    expect(screen.getByText(/Disconnect session and step away from desktop/i)).toBeInTheDocument();
  });

  test('activates the exit experience after logging the command', () => {
    render(<Terminal windowId="test-terminal" />);
    const input = screen.getByRole('textbox');

    fireEvent.change(input, { target: { value: 'exit' } });
    fireEvent.keyDown(input, { key: 'Enter', code: 'Enter' });

    expect(screen.getByText(/macintosh:\/ > exit/i)).toBeInTheDocument();
    expect(requestExitExperience).toHaveBeenCalledTimes(1);
  });

  test('activates the exit experience using logout alias', () => {
    render(<Terminal windowId="test-terminal" />);
    const input = screen.getByRole('textbox');

    fireEvent.change(input, { target: { value: 'logout' } });
    fireEvent.keyDown(input, { key: 'Enter', code: 'Enter' });

    expect(screen.getByText(/macintosh:\/ > logout/i)).toBeInTheDocument();
    expect(requestExitExperience).toHaveBeenCalledTimes(1);
  });
});
