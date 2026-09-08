import { render, screen, fireEvent } from '@testing-library/react';
import { expect, test, describe, vi } from 'vitest';

let mockFoundEggIds = ['hypercard-stack', 'time-machine-hd'];
const mockResetProgress = vi.fn();
const mockUnlockAll = vi.fn();

vi.mock('../useEasterEggProgress', () => ({
  useEasterEggProgress: (
    selector: (s: {
      foundEggIds: string[];
      resetProgress: () => void;
      unlockAll: () => void;
    }) => unknown,
  ) =>
    selector({
      foundEggIds: mockFoundEggIds,
      resetProgress: mockResetProgress,
      unlockAll: mockUnlockAll,
    }),
}));

vi.mock('../../../components/UIKit', () => ({
  MacProgress: ({ value, max }: { value: number; max: number }) => (
    <div data-testid="progress">{value}/{max}</div>
  ),
  MacButton: ({ children, onClick }: { children: React.ReactNode; onClick?: () => void }) => (
    <button data-testid="mac-button" onClick={onClick}>{children}</button>
  ),
}));

import { EasterEggLogDocument } from './EasterEggLogDocument';
import { useWindowManager } from '../../../store/useWindowManager';

describe('EasterEggLogDocument', () => {
  beforeEach(() => {
    mockFoundEggIds = ['hypercard-stack', 'time-machine-hd'];
  });

  test('shows found count', () => {
    render(<EasterEggLogDocument />);
    expect(screen.getByText('Found 2 of 9')).toBeInTheDocument();
    expect(screen.queryByText(/Reality Breach Detected/i)).not.toBeInTheDocument();
  });

  test('shows progress', () => {
    render(<EasterEggLogDocument />);
    expect(screen.getByTestId('progress')).toHaveTextContent('2/9');
  });

  test('renders found egg labels', () => {
    render(<EasterEggLogDocument />);
    expect(screen.getByText('HyperCard Stack')).toBeInTheDocument();
    expect(screen.getByText('Time Machine HD')).toBeInTheDocument();
  });

  test('shows final exit prompt when all prior 8 eggs are found', () => {
    mockFoundEggIds = [
      'hypercard-stack',
      'time-machine-hd',
      'special-menu',
      'last-disk',
      'trash-bomb',
      'terminal-matrix',
      'konami-code',
      'pirate-mac',
    ];

    render(<EasterEggLogDocument />);
    expect(screen.getByText('Found 8 of 9')).toBeInTheDocument();
    expect(screen.getByText(/Reality Breach Detected/i)).toBeInTheDocument();
    expect(screen.getByText('Terminal')).toBeInTheDocument();
    expect(screen.getByText(/"exit"/i)).toBeInTheDocument();
  });

  test('calls unlockAll when clicking Unlock All (Dev) button', () => {
    render(<EasterEggLogDocument />);
    const button = screen.getByRole('button', { name: /Unlock All \(Dev\)/i });
    fireEvent.click(button);
    expect(mockUnlockAll).toHaveBeenCalledTimes(1);
  });

  test('expands window size if content exceeds window height', async () => {
    const originalScrollHeight = Object.getOwnPropertyDescriptor(
      HTMLElement.prototype,
      'scrollHeight',
    );
    Object.defineProperty(HTMLElement.prototype, 'scrollHeight', {
      configurable: true,
      value: 350,
    });

    const mockUpdateWindowBounds = vi.fn();
    useWindowManager.setState({
      windows: {
        easterEggLog: {
          id: 'easterEggLog',
          title: 'Easter Eggs',
          position: { x: 100, y: 100 },
          size: { width: 360, height: 100 },
          zIndex: 10,
        },
      },
      updateWindowBounds: mockUpdateWindowBounds,
    });

    render(
      <div data-window-id="easterEggLog">
        <EasterEggLogDocument />
      </div>,
    );

    try {
      await vi.waitFor(() => {
        expect(mockUpdateWindowBounds).toHaveBeenCalledWith(
          'easterEggLog',
          expect.objectContaining({
            size: expect.objectContaining({
              height: expect.any(Number),
            }),
          }),
        );
      });
    } finally {
      if (originalScrollHeight) {
        Object.defineProperty(
          HTMLElement.prototype,
          'scrollHeight',
          originalScrollHeight,
        );
      }
    }
  });
});
