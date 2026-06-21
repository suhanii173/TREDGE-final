import { describe, it, expect, vi, beforeEach } from 'vitest';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderWithProviders, createMockAuthValue } from '@/test/test-utils';
import Missions from '@/pages/Missions';

vi.mock('@/lib/AuthContext', () => ({
  useAuth: vi.fn(),
}));

vi.mock('@/api/base44Client', () => ({
  base44: {
    entities: {
      Mission: { filter: vi.fn() },
      MissionCompletion: { filter: vi.fn(), create: vi.fn() },
    },
    auth: {
      updateMe: vi.fn(),
    },
  },
}));

import { useAuth } from '@/lib/AuthContext';
import { base44 } from '@/api/base44Client';

const sampleMissions = [
  { id: 'm1', title: 'Bike to work', description: 'Skip the car for a day.', category: 'transport', difficulty: 'easy', xp_reward: 50, co2_saved: 2.5, frequency: 'daily' },
  { id: 'm2', title: 'Meatless Monday', description: 'Go plant-based for a day.', category: 'food', difficulty: 'medium', xp_reward: 75, co2_saved: 3.1, frequency: 'weekly' },
];

describe('Eco Missions page', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    delete window.location;
    window.location = { href: '' };
  });

  it('shows a loading skeleton while missions are being fetched', () => {
    useAuth.mockReturnValue(createMockAuthValue({ currentUser: null }));
    base44.entities.Mission.filter.mockReturnValue(new Promise(() => {}));

    renderWithProviders(<Missions />);

    expect(screen.getByText('Eco Missions')).toBeInTheDocument();
    // Mission cards aren't rendered yet; only skeleton placeholders are.
    expect(screen.queryByText('Bike to work')).not.toBeInTheDocument();
  });

  it('renders mission cards with category, difficulty, XP, and CO2 info once loaded', async () => {
    useAuth.mockReturnValue(createMockAuthValue({ currentUser: null }));
    base44.entities.Mission.filter.mockResolvedValue(sampleMissions);

    renderWithProviders(<Missions />);

    expect(await screen.findByText('Bike to work')).toBeInTheDocument();
    expect(screen.getByText('Meatless Monday')).toBeInTheDocument();
    expect(screen.getByText('50 XP')).toBeInTheDocument();
    expect(screen.getByText('2.5kg CO₂')).toBeInTheDocument();
  });

  it('filters missions by category', async () => {
    useAuth.mockReturnValue(createMockAuthValue({ currentUser: null }));
    base44.entities.Mission.filter.mockResolvedValue(sampleMissions);
    const user = userEvent.setup();

    renderWithProviders(<Missions />);
    await screen.findByText('Bike to work');

    await user.click(screen.getByRole('button', { name: 'transport' }));

    expect(screen.getByText('Bike to work')).toBeInTheDocument();
    expect(screen.queryByText('Meatless Monday')).not.toBeInTheDocument();
  });

  it('marks an already-completed mission as Done and disables its button', async () => {
    const currentUser = { id: 'user-1', xp: 0, eco_score: 50 };
    useAuth.mockReturnValue(createMockAuthValue({ currentUser }));
    base44.entities.Mission.filter.mockResolvedValue(sampleMissions);
    base44.entities.MissionCompletion.filter.mockResolvedValue([
      { mission_id: 'm1', status: 'verified', xp_earned: 50 },
    ]);

    renderWithProviders(<Missions />);
    await screen.findByText('Bike to work');

    const bikeCard = screen.getByText('Bike to work').closest('div.glass-card');
    expect(within(bikeCard).getByRole('button', { name: 'Done!' })).toBeDisabled();
  });

  it('completes a mission and updates XP, streak, and eco score for a logged-in user', async () => {
    const currentUser = {
      id: 'user-1', xp: 100, eco_score: 50, streak_days: 2,
      last_activity_date: null, total_co2_saved: 0, completed_missions: [],
    };
    const refreshUser = vi.fn();
    useAuth.mockReturnValue(createMockAuthValue({ currentUser, refreshUser }));
    base44.entities.Mission.filter.mockResolvedValue(sampleMissions);
    base44.entities.MissionCompletion.filter.mockResolvedValue([]);
    base44.entities.MissionCompletion.create.mockResolvedValue({ id: 'completion-1' });
    base44.auth.updateMe.mockResolvedValue({});

    const user = userEvent.setup();
    renderWithProviders(<Missions />);
    await screen.findByText('Bike to work');

    const bikeCard = screen.getByText('Bike to work').closest('div.glass-card');
    await user.click(within(bikeCard).getByRole('button', { name: 'Complete' }));

    await waitFor(() => {
      expect(base44.entities.MissionCompletion.create).toHaveBeenCalledWith(
        expect.objectContaining({ user_id: 'user-1', mission_id: 'm1', xp_earned: 50, status: 'verified' })
      );
    });
    expect(base44.auth.updateMe).toHaveBeenCalledWith(
      expect.objectContaining({ xp: 150, streak_days: 1, eco_score: 51 })
    );
    expect(refreshUser).toHaveBeenCalled();
    expect(await within(bikeCard).findByRole('button', { name: 'Done!' })).toBeInTheDocument();
  });

  it('disables the button immediately while a completion request is in flight (double-submit guard)', async () => {
    const currentUser = { id: 'user-1', xp: 0, eco_score: 50 };
    useAuth.mockReturnValue(createMockAuthValue({ currentUser, refreshUser: vi.fn() }));
    base44.entities.Mission.filter.mockResolvedValue(sampleMissions);
    base44.entities.MissionCompletion.filter.mockResolvedValue([]);
    let resolveCreate;
    base44.entities.MissionCompletion.create.mockReturnValue(new Promise((resolve) => { resolveCreate = resolve; }));

    const user = userEvent.setup();
    renderWithProviders(<Missions />);
    await screen.findByText('Bike to work');

    const bikeCard = screen.getByText('Bike to work').closest('div.glass-card');
    await user.click(within(bikeCard).getByRole('button', { name: 'Complete' }));

    expect(await within(bikeCard).findByRole('button', { name: 'Completing…' })).toBeDisabled();

    resolveCreate({ id: 'completion-1' });
    base44.auth.updateMe.mockResolvedValue({});
    await waitFor(() => {
      expect(base44.entities.MissionCompletion.create).toHaveBeenCalledTimes(1);
    });
  });

  it('redirects to /register instead of completing a mission when there is no current user', async () => {
    useAuth.mockReturnValue(createMockAuthValue({ currentUser: null }));
    base44.entities.Mission.filter.mockResolvedValue(sampleMissions);
    const user = userEvent.setup();

    renderWithProviders(<Missions />);
    await screen.findByText('Bike to work');

    const bikeCard = screen.getByText('Bike to work').closest('div.glass-card');
    await user.click(within(bikeCard).getByRole('button', { name: 'Complete' }));

    expect(window.location.href).toBe('/register');
    expect(base44.entities.MissionCompletion.create).not.toHaveBeenCalled();
  });

  it('shows an empty state when there are no missions to display', async () => {
    useAuth.mockReturnValue(createMockAuthValue({ currentUser: null }));
    base44.entities.Mission.filter.mockResolvedValue([]);

    renderWithProviders(<Missions />);

    expect(await screen.findByText('No missions in this category yet.')).toBeInTheDocument();
  });
});
