import { describe, it, expect, vi, beforeEach } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderWithProviders } from '@/test/test-utils';
import Login from '@/pages/Login';

vi.mock('@/api/base44Client', () => ({
  base44: {
    auth: {
      loginViaEmailPassword: vi.fn(),
      loginWithProvider: vi.fn(),
    },
  },
}));

import { base44 } from '@/api/base44Client';

describe('Login page', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    // Login.jsx navigates with window.location.href rather than react-router,
    // so we stub it out to observe the redirect without jsdom's "not implemented" noise.
    delete window.location;
    window.location = { href: '' };
  });

  it('renders email and password fields with accessible labels', () => {
    renderWithProviders(<Login />);

    expect(screen.getByLabelText('Email')).toBeInTheDocument();
    expect(screen.getByLabelText('Password')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /log in/i })).toBeInTheDocument();
  });

  it('logs in successfully and redirects to /dashboard', async () => {
    base44.auth.loginViaEmailPassword.mockResolvedValue({ access_token: 'abc' });
    const user = userEvent.setup();

    renderWithProviders(<Login />);

    await user.type(screen.getByLabelText('Email'), 'eco@warrior.com');
    await user.type(screen.getByLabelText('Password'), 'super-secret');
    await user.click(screen.getByRole('button', { name: /log in/i }));

    await waitFor(() => {
      expect(base44.auth.loginViaEmailPassword).toHaveBeenCalledWith('eco@warrior.com', 'super-secret');
    });

    await waitFor(() => {
      expect(window.location.href).toBe('/dashboard');
    });
  });

  it('shows an error message and does not redirect on invalid credentials', async () => {
    base44.auth.loginViaEmailPassword.mockRejectedValue(new Error('Invalid email or password'));
    const user = userEvent.setup();

    renderWithProviders(<Login />);

    await user.type(screen.getByLabelText('Email'), 'eco@warrior.com');
    await user.type(screen.getByLabelText('Password'), 'wrong-password');
    await user.click(screen.getByRole('button', { name: /log in/i }));

    expect(await screen.findByText('Invalid email or password')).toBeInTheDocument();
    expect(window.location.href).toBe('');
  });

  it('disables the submit button while the request is in flight', async () => {
    let resolveLogin;
    base44.auth.loginViaEmailPassword.mockReturnValue(
      new Promise((resolve) => { resolveLogin = resolve; })
    );
    const user = userEvent.setup();

    renderWithProviders(<Login />);

    await user.type(screen.getByLabelText('Email'), 'eco@warrior.com');
    await user.type(screen.getByLabelText('Password'), 'super-secret');
    await user.click(screen.getByRole('button', { name: /log in/i }));

    expect(await screen.findByRole('button', { name: /logging in/i })).toBeDisabled();

    resolveLogin({ access_token: 'abc' });
    await waitFor(() => {
      expect(window.location.href).toBe('/dashboard');
    });
  });

  it('triggers Google sign-in via base44.auth.loginWithProvider', async () => {
    const user = userEvent.setup();
    renderWithProviders(<Login />);

    await user.click(screen.getByRole('button', { name: /continue with google/i }));

    expect(base44.auth.loginWithProvider).toHaveBeenCalledWith('google', '/dashboard');
  });

  it('links to the register and forgot-password routes', () => {
    renderWithProviders(<Login />);

    expect(screen.getByRole('link', { name: /create one/i })).toHaveAttribute('href', '/register');
    expect(screen.getByRole('link', { name: /forgot password/i })).toHaveAttribute('href', '/forgot-password');
  });
});
