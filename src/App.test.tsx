import { render, screen, waitFor } from '@testing-library/react';
import { expect, test, describe, vi, beforeEach, afterEach } from 'vitest';

vi.mock('./components/Desktop', () => ({
  default: () => <div data-testid="desktop">Desktop</div>,
  preloadedWindowContainer: { preload: vi.fn().mockResolvedValue(null), getLoaded: vi.fn().mockReturnValue(null) },
}));

vi.mock('./components/CustomCursor', () => ({
  default: () => <div data-testid="cursor">Cursor</div>,
}));

vi.mock('./components/BadgeSharePage', () => ({
  BadgeSharePage: () => <div data-testid="badge-page">Badge</div>,
}));

vi.mock('./components/HapticsTester/HapticsTester', () => ({
  HapticsTester: () => <div data-testid="haptics-tester">Haptics</div>,
}));

vi.mock('./components/Window/WindowAppContent', () => ({
  preloadedApps: {},
}));

vi.mock('./components/Window/WindowDocumentContent', () => ({
  preloadedDocs: {},
}));

vi.mock('./features/easter-eggs/EasterEggProvider', () => ({
  EasterEggProvider: ({ children }: { children: React.ReactNode }) => children,
  preloadedEasterEggs: {},
}));

const originalLocation = window.location;

function mockLocation(pathname: string) {
  Object.defineProperty(window, 'location', {
    value: { ...originalLocation, pathname, href: `http://localhost${pathname}` },
    writable: true,
  });
}

describe('App', () => {
  beforeEach(() => {
    Object.defineProperty(window, 'location', {
      value: { ...originalLocation, pathname: '/' },
      writable: true,
    });
  });

  afterEach(() => {
    Object.defineProperty(window, 'location', {
      value: originalLocation,
      writable: true,
    });
  });

  test('renders haptics tester on /test route', async () => {
    mockLocation('/test');
    const App = (await import('./App')).default;
    render(<App />);
    expect(await screen.findByTestId('haptics-tester', {}, { timeout: 10000 })).toBeInTheDocument();
  }, 15000);

  test('renders badge share page on /badge route', async () => {
    mockLocation('/badge');
    const App = (await import('./App')).default;
    render(<App />);
    expect(await screen.findByTestId('badge-page', {}, { timeout: 10000 })).toBeInTheDocument();
  }, 15000);

  test('does not treat /badge-generator as the badge share page', async () => {
    mockLocation('/badge-generator');
    const App = (await import('./App')).default;
    render(<App />);
    expect(screen.queryByTestId('badge-page')).not.toBeInTheDocument();
    await waitFor(() => {
      const loaderOverlay = document.querySelector('[class*="_loaderOverlay"]');
      expect(loaderOverlay).toBeInTheDocument();
    });
  });

  test('renders loader on default route', async () => {
    const App = (await import('./App')).default;
    render(<App />);
    await waitFor(() => {
      const loaderOverlay = document.querySelector('[class*="_loaderOverlay"]');
      expect(loaderOverlay).toBeInTheDocument();
    });
  });

  test('renders desktop after async initialization', async () => {
    const App = (await import('./App')).default;
    render(<App />);

    await waitFor(
      () => {
        expect(screen.getByTestId('desktop')).toBeInTheDocument();
      },
      { timeout: 3000 },
    );
    expect(screen.getByRole('main', { name: 'Macintosh desktop' })).toBeInTheDocument();
  });
});
