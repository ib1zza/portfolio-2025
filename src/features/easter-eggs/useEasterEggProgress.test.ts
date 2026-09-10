import { expect, test, describe, vi } from 'vitest';

vi.mock('../../utils/storage', () => ({
  createThrottledLocalStorage: () => ({
    getItem: vi.fn(),
    setItem: vi.fn(),
    removeItem: vi.fn(),
  }),
}));

import { useEasterEggProgress } from './useEasterEggProgress';

describe('useEasterEggProgress', () => {
  beforeEach(() => {
    useEasterEggProgress.setState({ foundEggIds: [] });
  });

  test('initializes with empty foundEggIds', () => {
    const state = useEasterEggProgress.getState();
    expect(state.foundEggIds).toEqual([]);
  });

  test('markFound adds egg id', () => {
    const { markFound } = useEasterEggProgress.getState();
    markFound('hypercard-stack');
    expect(useEasterEggProgress.getState().foundEggIds).toContain('hypercard-stack');
  });

  test('markFound is no-op when egg already found', () => {
    useEasterEggProgress.setState({ foundEggIds: ['hypercard-stack'] });
    const { markFound } = useEasterEggProgress.getState();
    markFound('hypercard-stack');
    expect(useEasterEggProgress.getState().foundEggIds).toEqual(['hypercard-stack']);
  });

  test('markFound adds multiple unique eggs', () => {
    const { markFound } = useEasterEggProgress.getState();
    markFound('hypercard-stack');
    markFound('time-machine-hd');
    markFound('special-menu');
    expect(useEasterEggProgress.getState().foundEggIds).toHaveLength(3);
  });

  test('resetProgress clears all found eggs', () => {
    useEasterEggProgress.setState({ foundEggIds: ['hypercard-stack', 'time-machine-hd'] });
    const { resetProgress } = useEasterEggProgress.getState();
    resetProgress();
    expect(useEasterEggProgress.getState().foundEggIds).toEqual([]);
  });

  test('unlockAll populates all easter egg ids', () => {
    const { unlockAll } = useEasterEggProgress.getState();
    unlockAll();
    expect(useEasterEggProgress.getState().foundEggIds).toHaveLength(9);
  });

  test('derives verification code only when all required eggs are honestly marked', () => {
    const { markFound, getVerificationCode, resetProgress } =
      useEasterEggProgress.getState();

    resetProgress();
    expect(getVerificationCode()).toBeNull();

    const required = [
      'hypercard-stack',
      'time-machine-hd',
      'special-menu',
      'last-disk',
      'trash-bomb',
      'terminal-matrix',
      'konami-code',
      'pirate-mac',
    ] as const;

    // Find 7 eggs - should still be null
    for (let i = 0; i < required.length - 1; i++) {
      markFound(required[i]);
    }
    expect(getVerificationCode()).toBeNull();

    // Find the 8th egg
    markFound(required[required.length - 1]);
    expect(getVerificationCode()).toBe('SYS7-ARCH-7539-GOLDEN');
  });

  test('blocks verification code if state is tampered without proofs', () => {
    const { getVerificationCode } = useEasterEggProgress.getState();

    // Simulate user setting raw foundEggIds in state without cryptographic proof tokens
    useEasterEggProgress.setState({
      foundEggIds: [
        'hypercard-stack',
        'time-machine-hd',
        'special-menu',
        'last-disk',
        'trash-bomb',
        'terminal-matrix',
        'konami-code',
        'pirate-mac',
      ],
      proofTokens: {},
      integrityHash: 'fake-hash',
    });

    expect(getVerificationCode()).toBeNull();
    expect(useEasterEggProgress.getState().isAuthenticComplete()).toBe(false);
  });
});
