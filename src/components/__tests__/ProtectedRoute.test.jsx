import { describe, it, expect, vi, beforeEach } from 'vitest';
import { screen } from '@testing-library/react';
import { Routes, Route } from 'react-router-dom';
import { renderWithProviders, createMockAuthValue } from '@/test/test-utils';
import ProtectedRoute from '@/components/ProtectedRoute';

vi.mock('@/lib/AuthContext', () => ({
  useAuth: vi.fn(),
}));

import { useAuth } from '@/lib/AuthContext';

function renderProtectedRoute(authOverrides, { unauthenticatedElement = <div>Redirected to login</div> } = {}) {
  useAuth.mockReturnValue(createMockAuthValue(authOverrides));

  return renderWithProviders(
    <Routes>
      <Route element={<ProtectedRoute unauthenticatedElement={unauthenticatedElement} />}>
        <Route path="/" element={<div>Protected dashboard content</div>} />
      </Route>
    </Routes>
  );
}

describe('ProtectedRoute', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('shows the loading fallback while auth is being checked', () => {
    renderProtectedRoute({ isLoadingAuth: true, authChecked: false });

    expect(screen.getByRole('status')).toBeInTheDocument();
    expect(screen.queryByText('Protected dashboard content')).not.toBeInTheDocument();
  });

  it('shows the loading fallback when auth has not been checked yet, even if not currently loading', () => {
    renderProtectedRoute({ isLoadingAuth: false, authChecked: false });

    expect(screen.getByRole('status')).toBeInTheDocument();
  });

  it('calls checkUserAuth exactly once when auth has not been checked', () => {
    const checkUserAuth = vi.fn();
    renderProtectedRoute({ isLoadingAuth: false, authChecked: false, checkUserAuth });

    expect(checkUserAuth).toHaveBeenCalledTimes(1);
  });

  it('does not call checkUserAuth again once auth has already been checked', () => {
    const checkUserAuth = vi.fn();
    renderProtectedRoute({ isLoadingAuth: false, authChecked: true, isAuthenticated: true, checkUserAuth });

    expect(checkUserAuth).not.toHaveBeenCalled();
  });

  it('renders the protected content when authenticated', () => {
    renderProtectedRoute({ authChecked: true, isLoadingAuth: false, isAuthenticated: true });

    expect(screen.getByText('Protected dashboard content')).toBeInTheDocument();
  });

  it('renders the unauthenticatedElement when not authenticated', () => {
    renderProtectedRoute({ authChecked: true, isLoadingAuth: false, isAuthenticated: false });

    expect(screen.getByText('Redirected to login')).toBeInTheDocument();
    expect(screen.queryByText('Protected dashboard content')).not.toBeInTheDocument();
  });

  it('renders the unauthenticatedElement when there is a generic auth error', () => {
    renderProtectedRoute({
      authChecked: true,
      isLoadingAuth: false,
      isAuthenticated: false,
      authError: { type: 'auth_required', message: 'Authentication required' },
    });

    expect(screen.getByText('Redirected to login')).toBeInTheDocument();
  });

  it('renders UserNotRegisteredError when authError.type is user_not_registered', () => {
    renderProtectedRoute({
      authChecked: true,
      isLoadingAuth: false,
      isAuthenticated: false,
      authError: { type: 'user_not_registered', message: 'User not registered for this app' },
    });

    expect(screen.queryByText('Redirected to login')).not.toBeInTheDocument();
    expect(screen.queryByText('Protected dashboard content')).not.toBeInTheDocument();
  });
});
