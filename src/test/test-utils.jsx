import { vi } from 'vitest';
import { render } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

/**
 * Creates a fresh QueryClient per test so cached query state never leaks
 * between tests. Retries are disabled so failed-fetch tests resolve fast
 * instead of waiting through retry backoff.
 */
export function createTestQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: { retry: false, refetchOnWindowFocus: false },
      mutations: { retry: false },
    },
  });
}

/**
 * Renders a component wrapped in MemoryRouter + QueryClientProvider, which
 * is what every page in this app expects from App.jsx in production.
 *
 * @param {React.ReactElement} ui
 * @param {object} [options]
 * @param {string[]} [options.routerProps.initialEntries] - initial route(s) for MemoryRouter
 */
export function renderWithProviders(ui, { routerProps = { initialEntries: ['/'] }, queryClient, ...renderOptions } = {}) {
  const client = queryClient || createTestQueryClient();

  function Wrapper({ children }) {
    return (
      <QueryClientProvider client={client}>
        <MemoryRouter {...routerProps}>
          {children}
        </MemoryRouter>
      </QueryClientProvider>
    );
  }

  return render(ui, { wrapper: Wrapper, ...renderOptions });
}

/**
 * Builds a mock useAuth() return value with sensible defaults, so each test
 * only needs to override the fields it cares about.
 */
export function createMockAuthValue(overrides = {}) {
  return {
    user: null,
    currentUser: null,
    isAuthenticated: false,
    isLoadingAuth: false,
    isLoadingPublicSettings: false,
    authError: null,
    appPublicSettings: null,
    authChecked: true,
    logout: vi.fn(),
    navigateToLogin: vi.fn(),
    checkUserAuth: vi.fn(),
    checkAppState: vi.fn(),
    refreshUser: vi.fn(),
    ...overrides,
  };
}
