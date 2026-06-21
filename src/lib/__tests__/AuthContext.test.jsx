import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, act } from '@testing-library/react';
import { AuthProvider, useAuth } from '@/lib/AuthContext';

// Mock the base44 client at the same boundary every page in the app uses.
vi.mock('@/api/base44Client', () => ({
  base44: {
    auth: {
      me: vi.fn(),
      logout: vi.fn(),
      redirectToLogin: vi.fn(),
    },
  },
}));

// Mock the SDK's low-level axios client factory used directly by AuthContext
// to check app-level public settings before checking user auth.
const mockAppClientGet = vi.fn();
vi.mock('@base44/sdk/dist/utils/axios-client', () => ({
  createAxiosClient: () => ({
    get: mockAppClientGet,
  }),
}));

vi.mock('@/lib/app-params', () => ({
  appParams: {
    appId: 'test-app-id',
    token: null,
    functionsVersion: null,
    appBaseUrl: null,
  },
}));

import { base44 } from '@/api/base44Client';
import { appParams } from '@/lib/app-params';

// A small consumer component that surfaces useAuth() state as text/buttons,
// so tests can assert on rendered output rather than reaching into internals.
function AuthProbe() {
  const auth = useAuth();
  return (
    <div>
      <div data-testid="loading">{String(auth.isLoadingAuth)}</div>
      <div data-testid="authenticated">{String(auth.isAuthenticated)}</div>
      <div data-testid="auth-checked">{String(auth.authChecked)}</div>
      <div data-testid="user-name">{auth.currentUser?.full_name || 'none'}</div>
      <div data-testid="error-type">{auth.authError?.type || 'none'}</div>
      <button onClick={() => auth.logout()}>Logout</button>
      <button onClick={() => auth.refreshUser()}>Refresh</button>
    </div>
  );
}

describe('AuthContext', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    appParams.token = null;
  });

  it('finishes loading as unauthenticated when there is no token', async () => {
    mockAppClientGet.mockResolvedValue({ id: 'test-app-id', public_settings: {} });

    render(
      <AuthProvider>
        <AuthProbe />
      </AuthProvider>
    );

    await waitFor(() => {
      expect(screen.getByTestId('auth-checked')).toHaveTextContent('true');
    });

    expect(screen.getByTestId('authenticated')).toHaveTextContent('false');
    expect(screen.getByTestId('loading')).toHaveTextContent('false');
    expect(base44.auth.me).not.toHaveBeenCalled();
  });

  it('authenticates the user when a token is present and base44.auth.me resolves', async () => {
    appParams.token = 'valid-token';
    mockAppClientGet.mockResolvedValue({ id: 'test-app-id', public_settings: {} });
    base44.auth.me.mockResolvedValue({ id: 'user-1', full_name: 'Ada Lovelace', xp: 100 });

    render(
      <AuthProvider>
        <AuthProbe />
      </AuthProvider>
    );

    await waitFor(() => {
      expect(screen.getByTestId('authenticated')).toHaveTextContent('true');
    });

    expect(screen.getByTestId('user-name')).toHaveTextContent('Ada Lovelace');
    expect(screen.getByTestId('auth-checked')).toHaveTextContent('true');
  });

  it('exposes an auth_required error when the token is invalid (401)', async () => {
    appParams.token = 'expired-token';
    mockAppClientGet.mockResolvedValue({ id: 'test-app-id', public_settings: {} });
    const unauthorizedError = Object.assign(new Error('Unauthorized'), { status: 401 });
    base44.auth.me.mockRejectedValue(unauthorizedError);

    render(
      <AuthProvider>
        <AuthProbe />
      </AuthProvider>
    );

    await waitFor(() => {
      expect(screen.getByTestId('error-type')).toHaveTextContent('auth_required');
    });

    expect(screen.getByTestId('authenticated')).toHaveTextContent('false');
  });

  it('surfaces a user_not_registered error from the app public-settings check', async () => {
    const forbiddenError = Object.assign(new Error('Forbidden'), {
      status: 403,
      data: { extra_data: { reason: 'user_not_registered' } },
    });
    mockAppClientGet.mockRejectedValue(forbiddenError);

    render(
      <AuthProvider>
        <AuthProbe />
      </AuthProvider>
    );

    await waitFor(() => {
      expect(screen.getByTestId('error-type')).toHaveTextContent('user_not_registered');
    });
  });

  it('calls base44.auth.logout with the current URL on logout()', async () => {
    mockAppClientGet.mockResolvedValue({ id: 'test-app-id', public_settings: {} });

    render(
      <AuthProvider>
        <AuthProbe />
      </AuthProvider>
    );

    await waitFor(() => {
      expect(screen.getByTestId('auth-checked')).toHaveTextContent('true');
    });

    act(() => {
      screen.getByText('Logout').click();
    });

    expect(base44.auth.logout).toHaveBeenCalledWith(window.location.href);
  });

  it('refreshUser re-fetches the current user via base44.auth.me', async () => {
    mockAppClientGet.mockResolvedValue({ id: 'test-app-id', public_settings: {} });
    base44.auth.me.mockResolvedValue({ id: 'user-2', full_name: 'Grace Hopper' });

    render(
      <AuthProvider>
        <AuthProbe />
      </AuthProvider>
    );

    await waitFor(() => {
      expect(screen.getByTestId('auth-checked')).toHaveTextContent('true');
    });

    await act(async () => {
      screen.getByText('Refresh').click();
    });

    await waitFor(() => {
      expect(screen.getByTestId('user-name')).toHaveTextContent('Grace Hopper');
    });
  });

  it('throws when useAuth is used outside an AuthProvider', () => {
    // Suppress the expected React error boundary console noise for this assertion.
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(() => render(<AuthProbe />)).toThrow('useAuth must be used within an AuthProvider');
    consoleError.mockRestore();
  });
});
