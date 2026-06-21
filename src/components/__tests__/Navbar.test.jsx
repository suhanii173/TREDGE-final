import { describe, it, expect, vi, beforeEach } from 'vitest';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderWithProviders, createMockAuthValue } from '@/test/test-utils';
import Navbar from '@/components/layout/Navbar';

vi.mock('@/lib/AuthContext', () => ({
  useAuth: vi.fn(),
}));

import { useAuth } from '@/lib/AuthContext';

describe('Navbar', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('shows Sign In and Get Started for anonymous users, and hides the desktop nav links', () => {
    useAuth.mockReturnValue(createMockAuthValue({ currentUser: null }));
    renderWithProviders(<Navbar />);

    expect(screen.getByRole('link', { name: /sign in/i })).toHaveAttribute('href', '/login');
    expect(screen.getByRole('link', { name: /get started/i })).toHaveAttribute('href', '/register');
    expect(screen.queryByRole('link', { name: /^dashboard$/i })).not.toBeInTheDocument();
  });

  it('shows the Dashboard button and all nav links for a logged-in user', () => {
    useAuth.mockReturnValue(createMockAuthValue({ currentUser: { id: 'user-1', full_name: 'Eco Warrior' } }));
    renderWithProviders(<Navbar />);

    const dashboardLinks = screen.getAllByRole('link', { name: /^dashboard$/i });
    expect(dashboardLinks.length).toBeGreaterThanOrEqual(1);
    dashboardLinks.forEach(link => expect(link).toHaveAttribute('href', '/dashboard'));
    expect(screen.getAllByRole('link', { name: /calculator/i }).length).toBeGreaterThan(0);
    expect(screen.getAllByRole('link', { name: /missions/i }).length).toBeGreaterThan(0);
    expect(screen.getAllByRole('link', { name: /ai chat/i }).length).toBeGreaterThan(0);
    expect(screen.getAllByRole('link', { name: /leaderboard/i }).length).toBeGreaterThan(0);
    expect(screen.getAllByRole('link', { name: /^earth$/i }).length).toBeGreaterThan(0);
    expect(screen.queryByRole('link', { name: /sign in/i })).not.toBeInTheDocument();
  });

  it('renders the TREDGE logo linking back to the homepage', () => {
    useAuth.mockReturnValue(createMockAuthValue({ currentUser: null }));
    renderWithProviders(<Navbar />);

    expect(screen.getByRole('link', { name: /tredge/i })).toHaveAttribute('href', '/');
  });

  it('has an accessible label on the main navigation landmark', () => {
    useAuth.mockReturnValue(createMockAuthValue({ currentUser: null }));
    renderWithProviders(<Navbar />);

    expect(screen.getByRole('navigation', { name: /main navigation/i })).toBeInTheDocument();
  });

  it('does not render the mobile menu toggle for anonymous users', () => {
    useAuth.mockReturnValue(createMockAuthValue({ currentUser: null }));
    renderWithProviders(<Navbar />);

    expect(screen.queryByLabelText(/open menu/i)).not.toBeInTheDocument();
  });

  it('toggles the mobile menu open/closed with correct aria-expanded and aria-label', async () => {
    useAuth.mockReturnValue(createMockAuthValue({ currentUser: { id: 'user-1' } }));
    const user = userEvent.setup();
    renderWithProviders(<Navbar />);

    const toggle = screen.getByRole('button', { name: /open menu/i });
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    expect(toggle).toHaveAttribute('aria-controls', 'mobile-nav-menu');

    await user.click(toggle);

    const closeToggle = screen.getByRole('button', { name: /close menu/i });
    expect(closeToggle).toHaveAttribute('aria-expanded', 'true');
    expect(document.getElementById('mobile-nav-menu')).toBeInTheDocument();

    await user.click(closeToggle);
    expect(screen.getByRole('button', { name: /open menu/i })).toHaveAttribute('aria-expanded', 'false');
  });

  it('closes the mobile menu when a nav link inside it is clicked', async () => {
    useAuth.mockReturnValue(createMockAuthValue({ currentUser: { id: 'user-1' } }));
    const user = userEvent.setup();
    renderWithProviders(<Navbar />);

    await user.click(screen.getByRole('button', { name: /open menu/i }));
    expect(document.getElementById('mobile-nav-menu')).toBeInTheDocument();

    const mobileMenu = document.getElementById('mobile-nav-menu');
    const calculatorLinkInMenu = Array.from(mobileMenu.querySelectorAll('a')).find(a => a.textContent.includes('Calculator'));
    await user.click(calculatorLinkInMenu);

    expect(screen.getByRole('button', { name: /open menu/i })).toHaveAttribute('aria-expanded', 'false');
  });
});
