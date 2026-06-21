import { describe, it, expect, vi, beforeEach } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderWithProviders } from '@/test/test-utils';
import Register from '@/pages/Register';

vi.mock('@/api/base44Client', () => ({
  base44: {
    auth: {
      register: vi.fn(),
      verifyOtp: vi.fn(),
      setToken: vi.fn(),
      resendOtp: vi.fn(),
      loginWithProvider: vi.fn(),
    },
  },
}));

vi.mock('@/components/ui/use-toast', () => ({
  toast: vi.fn(),
}));

import { base44 } from '@/api/base44Client';
import { toast } from '@/components/ui/use-toast';

async function fillSignupForm(user, { email = 'eco@warrior.com', password = 'super-secret', confirm = password } = {}) {
  await user.type(screen.getByLabelText('Email'), email);
  await user.type(screen.getByLabelText('Password'), password);
  await user.type(screen.getByLabelText('Confirm Password'), confirm);
}

describe('Register page', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    delete window.location;
    window.location = { href: '' };
  });

  it('renders the signup form with accessible labels', () => {
    renderWithProviders(<Register />);

    expect(screen.getByLabelText('Email')).toBeInTheDocument();
    expect(screen.getByLabelText('Password')).toBeInTheDocument();
    expect(screen.getByLabelText('Confirm Password')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /create account/i })).toBeInTheDocument();
  });

  it('blocks submission and shows an error when passwords do not match', async () => {
    const user = userEvent.setup();
    renderWithProviders(<Register />);

    await fillSignupForm(user, { password: 'super-secret', confirm: 'different-secret' });
    await user.click(screen.getByRole('button', { name: /create account/i }));

    expect(await screen.findByText('Passwords do not match')).toBeInTheDocument();
    expect(base44.auth.register).not.toHaveBeenCalled();
  });

  it('registers and moves to the OTP verification screen on success', async () => {
    base44.auth.register.mockResolvedValue({});
    const user = userEvent.setup();
    renderWithProviders(<Register />);

    await fillSignupForm(user);
    await user.click(screen.getByRole('button', { name: /create account/i }));

    await waitFor(() => {
      expect(base44.auth.register).toHaveBeenCalledWith({ email: 'eco@warrior.com', password: 'super-secret' });
    });

    expect(await screen.findByText('Verify your email')).toBeInTheDocument();
    expect(screen.getByText(/we sent a code to eco@warrior.com/i)).toBeInTheDocument();
  });

  it('shows a registration error and stays on the signup form on failure', async () => {
    base44.auth.register.mockRejectedValue(new Error('Email already in use'));
    const user = userEvent.setup();
    renderWithProviders(<Register />);

    await fillSignupForm(user);
    await user.click(screen.getByRole('button', { name: /create account/i }));

    expect(await screen.findByText('Email already in use')).toBeInTheDocument();
    expect(screen.queryByText('Verify your email')).not.toBeInTheDocument();
  });

  it('verifies the OTP, sets the token, and redirects to /dashboard', async () => {
    base44.auth.register.mockResolvedValue({});
    base44.auth.verifyOtp.mockResolvedValue({ access_token: 'new-token' });
    base44.auth.setToken.mockResolvedValue();
    const user = userEvent.setup();
    renderWithProviders(<Register />);

    await fillSignupForm(user);
    await user.click(screen.getByRole('button', { name: /create account/i }));
    await screen.findByText('Verify your email');

    const otpInput = screen.getByRole('textbox', { hidden: true });
    await user.type(otpInput, '123456');

    await user.click(screen.getByRole('button', { name: /verify/i }));

    await waitFor(() => {
      expect(base44.auth.verifyOtp).toHaveBeenCalledWith({ email: 'eco@warrior.com', otpCode: '123456' });
    });
    expect(base44.auth.setToken).toHaveBeenCalledWith('new-token');
    await waitFor(() => {
      expect(window.location.href).toBe('/dashboard');
    });
    otpInput.blur();
  });

  it('shows an error for an invalid verification code without redirecting', async () => {
    base44.auth.register.mockResolvedValue({});
    base44.auth.verifyOtp.mockRejectedValue(new Error('Invalid verification code'));
    const user = userEvent.setup();
    renderWithProviders(<Register />);

    await fillSignupForm(user);
    await user.click(screen.getByRole('button', { name: /create account/i }));
    await screen.findByText('Verify your email');

    const otpInput = screen.getByRole('textbox', { hidden: true });
    await user.type(otpInput, '123456');
    await user.click(screen.getByRole('button', { name: /verify/i }));

    expect(await screen.findByText('Invalid verification code')).toBeInTheDocument();
    expect(window.location.href).toBe('');
    otpInput.blur();
  });

  it('resends the OTP code and shows a confirmation toast', async () => {
    base44.auth.register.mockResolvedValue({});
    base44.auth.resendOtp.mockResolvedValue();
    const user = userEvent.setup();
    renderWithProviders(<Register />);

    await fillSignupForm(user);
    await user.click(screen.getByRole('button', { name: /create account/i }));
    await screen.findByText('Verify your email');

    await user.click(screen.getByRole('button', { name: /resend/i }));

    await waitFor(() => {
      expect(base44.auth.resendOtp).toHaveBeenCalledWith('eco@warrior.com');
    });
    expect(toast).toHaveBeenCalledWith(expect.objectContaining({ title: 'Code sent' }));
  });
});
