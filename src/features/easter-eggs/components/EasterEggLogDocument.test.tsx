import { render, screen } from '@testing-library/react';
import { expect, test, describe, vi } from 'vitest';

const mockResetProgress = vi.fn();

vi.mock('../useEasterEggProgress', () => ({
  useEasterEggProgress: (selector: (s: { foundEggIds: string[]; resetProgress: () => void }) => unknown) =>
    selector({
      foundEggIds: ['hypercard-stack', 'time-machine-hd'],
      resetProgress: mockResetProgress,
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

describe('EasterEggLogDocument', () => {
  test('shows found count', () => {
    render(<EasterEggLogDocument />);
    expect(screen.getByText('Found 2 of 8')).toBeInTheDocument();
  });

  test('shows progress', () => {
    render(<EasterEggLogDocument />);
    expect(screen.getByTestId('progress')).toHaveTextContent('2/8');
  });

  test('renders found egg labels', () => {
    render(<EasterEggLogDocument />);
    expect(screen.getByText('HyperCard Stack')).toBeInTheDocument();
    expect(screen.getByText('Time Machine HD')).toBeInTheDocument();
  });
});
