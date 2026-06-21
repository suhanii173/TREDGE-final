import { describe, it, expect, vi, beforeEach } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import { renderWithProviders, createMockAuthValue } from '@/test/test-utils';
import Dashboard from '@/pages/Dashboard';

vi.mock('@/lib/AuthContext', () => ({
  useAuth: vi.fn(),
}));

vi.mock('@/api/base44Client', () => ({
  base44: {
    entities: {
      FootprintRecord: { filter: vi.fn() },
    },
  },
}));

import { useAuth } from '@/lib/AuthContext';
import { base44 } from '@/api/base44Client';

const baseUser = {
  id: 'user-1',
  full_name: 'Priya Sharma',
  xp: 250,
  level: 1,
  eco_score: 72,
  streak_days: 5,
  total_co2_saved: 12.4,
};

describe('Dashboard page', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('greets the user by their first name', async () => {
    useAuth.mockReturnValue(createMockAuthValue({ currentUser: baseUser }));
    base44.entities.FootprintRecord.filter.mockResolvedValue([]);

    renderWithProviders(<Dashboard />);

    expect(screen.getByText(/priya/i)).toBeInTheDocument();
    await waitFor(() => expect(base44.entities.FootprintRecord.filter).toHaveBeenCalled());
  });

  it('falls back to "Eco Warrior" when there is no current user', () => {
    useAuth.mockReturnValue(createMockAuthValue({ currentUser: null }));

    renderWithProviders(<Dashboard />);

    expect(screen.getByText(/eco warrior/i)).toBeInTheDocument();
    // No user means the fetch effect never runs, so the FootprintRecord API should not be called.
    expect(base44.entities.FootprintRecord.filter).not.toHaveBeenCalled();
  });

  it('renders the stat cards using values from currentUser', async () => {
    useAuth.mockReturnValue(createMockAuthValue({ currentUser: baseUser }));
    base44.entities.FootprintRecord.filter.mockResolvedValue([]);

    renderWithProviders(<Dashboard />);

    expect(screen.getByText('72')).toBeInTheDocument(); // Eco Score
    expect(screen.getByText('250')).toBeInTheDocument(); // XP Points
    expect(screen.getByText('5')).toBeInTheDocument(); // Day Streak
    expect(screen.getByText('12.4')).toBeInTheDocument(); // CO2 Saved

    await waitFor(() => {
      expect(base44.entities.FootprintRecord.filter).toHaveBeenCalledWith(
        { user_id: 'user-1' }, '-created_date', 7
      );
    });
  });

  it('shows a loading skeleton while footprint records are being fetched', async () => {
    useAuth.mockReturnValue(createMockAuthValue({ currentUser: baseUser }));
    let resolveFilter;
    base44.entities.FootprintRecord.filter.mockReturnValue(new Promise((resolve) => { resolveFilter = resolve; }));

    renderWithProviders(<Dashboard />);

    expect(screen.getByLabelText(/loading recent footprint logs/i)).toBeInTheDocument();
    resolveFilter([]);
    await waitFor(() => {
      expect(screen.queryByLabelText(/loading recent footprint logs/i)).not.toBeInTheDocument();
    });
  });

  it('renders recent footprint logs once loaded', async () => {
    useAuth.mockReturnValue(createMockAuthValue({ currentUser: baseUser }));
    base44.entities.FootprintRecord.filter.mockResolvedValue([
      { id: 'r1', date: '2026-06-18', sustainability_score: 80, total_daily: 14.2 },
      { id: 'r2', date: '2026-06-17', sustainability_score: 65, total_daily: 18.9 },
    ]);

    renderWithProviders(<Dashboard />);

    expect(await screen.findByText('Recent Footprint Logs')).toBeInTheDocument();
    expect(screen.getByText('2026-06-18')).toBeInTheDocument();
    expect(screen.getByText('14.2')).toBeInTheDocument();
    expect(screen.queryByLabelText(/loading recent footprint logs/i)).not.toBeInTheDocument();
  });

  it('shows the empty state with a call-to-action when there are no records', async () => {
    useAuth.mockReturnValue(createMockAuthValue({ currentUser: baseUser }));
    base44.entities.FootprintRecord.filter.mockResolvedValue([]);

    renderWithProviders(<Dashboard />);

    expect(await screen.findByText('Start Your Journey')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /calculate footprint/i })).toHaveAttribute('href', '/calculator');
  });

  it('logs but does not crash when the footprint fetch fails', async () => {
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
    useAuth.mockReturnValue(createMockAuthValue({ currentUser: baseUser }));
    base44.entities.FootprintRecord.filter.mockRejectedValue(new Error('Network down'));

    renderWithProviders(<Dashboard />);

    expect(await screen.findByText('Start Your Journey')).toBeInTheDocument();
    expect(consoleError).toHaveBeenCalled();
    consoleError.mockRestore();
  });

  it('renders Quick Action links to calculator, missions, AI chat, and leaderboard', async () => {
    useAuth.mockReturnValue(createMockAuthValue({ currentUser: baseUser }));
    base44.entities.FootprintRecord.filter.mockResolvedValue([]);

    renderWithProviders(<Dashboard />);

    expect(screen.getByRole('link', { name: /log footprint/i })).toHaveAttribute('href', '/calculator');
    expect(screen.getByRole('link', { name: /view missions/i })).toHaveAttribute('href', '/missions');
    expect(screen.getByRole('link', { name: /ask ai coach/i })).toHaveAttribute('href', '/ai-chat');
    expect(screen.getByRole('link', { name: /leaderboard/i })).toHaveAttribute('href', '/leaderboard');
    await waitFor(() => expect(base44.entities.FootprintRecord.filter).toHaveBeenCalled());
  });
});
