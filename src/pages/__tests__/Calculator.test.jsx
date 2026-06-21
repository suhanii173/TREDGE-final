import { describe, it, expect, vi, beforeEach } from 'vitest';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderWithProviders, createMockAuthValue } from '@/test/test-utils';
import Calculator from '@/pages/Calculator';

vi.mock('@/lib/AuthContext', () => ({
  useAuth: vi.fn(),
}));

vi.mock('@/api/base44Client', () => ({
  base44: {
    entities: {
      FootprintRecord: { create: vi.fn() },
    },
    auth: {
      updateMe: vi.fn(),
    },
  },
}));

import { useAuth } from '@/lib/AuthContext';
import { base44 } from '@/api/base44Client';

async function goToLastStep(user) {
  for (let i = 0; i < 5; i++) {
    await user.click(screen.getByRole('button', { name: /^next$/i }));
  }
}

describe('Carbon Calculator page', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    delete window.location;
    window.location = { href: '' };
  });

  it('renders step 1 (Transport) with a labeled toggle group reflecting the default selection', () => {
    useAuth.mockReturnValue(createMockAuthValue({ currentUser: null }));
    renderWithProviders(<Calculator />);

    expect(screen.getByText('Step 1 of 6')).toBeInTheDocument();
    const group = screen.getByRole('group', { name: /primary transport mode/i });
    const carPetrolBtn = within(group).getByRole('button', { name: /car petrol/i });
    expect(carPetrolBtn).toHaveAttribute('aria-pressed', 'true');

    const busBtn = within(group).getByRole('button', { name: /^bus$/i });
    expect(busBtn).toHaveAttribute('aria-pressed', 'false');
  });

  it('updates the selected transport mode when a toggle button is clicked', async () => {
    useAuth.mockReturnValue(createMockAuthValue({ currentUser: null }));
    const user = userEvent.setup();
    renderWithProviders(<Calculator />);

    const group = screen.getByRole('group', { name: /primary transport mode/i });
    await user.click(within(group).getByRole('button', { name: /bicycle/i }));

    expect(within(group).getByRole('button', { name: /bicycle/i })).toHaveAttribute('aria-pressed', 'true');
    expect(within(group).getByRole('button', { name: /car petrol/i })).toHaveAttribute('aria-pressed', 'false');
  });

  it('navigates forward through all 6 steps and shows the correct step label each time', async () => {
    useAuth.mockReturnValue(createMockAuthValue({ currentUser: null }));
    const user = userEvent.setup();
    renderWithProviders(<Calculator />);

    const expectedLabels = ['Step 1 of 6', 'Step 2 of 6', 'Step 3 of 6', 'Step 4 of 6', 'Step 5 of 6', 'Step 6 of 6'];
    for (let i = 1; i < expectedLabels.length; i++) {
      await user.click(screen.getByRole('button', { name: /^next$/i }));
      expect(screen.getByText(expectedLabels[i])).toBeInTheDocument();
    }
  });

  it('navigates backward with the Back button', async () => {
    useAuth.mockReturnValue(createMockAuthValue({ currentUser: null }));
    const user = userEvent.setup();
    renderWithProviders(<Calculator />);

    await user.click(screen.getByRole('button', { name: /^next$/i }));
    expect(screen.getByText('Step 2 of 6')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /^back$/i }));
    expect(screen.getByText('Step 1 of 6')).toBeInTheDocument();
  });

  it('computes and displays results for an anonymous user without saving anything', async () => {
    useAuth.mockReturnValue(createMockAuthValue({ currentUser: null }));
    const user = userEvent.setup();
    renderWithProviders(<Calculator />);

    await goToLastStep(user);
    await user.click(screen.getByRole('button', { name: /calculate results/i }));

    expect(await screen.findByText('Your Results')).toBeInTheDocument();
    expect(screen.getByText(/eco score:/i)).toBeInTheDocument();
    expect(base44.entities.FootprintRecord.create).not.toHaveBeenCalled();
  });

  it('saves a FootprintRecord and updates user stats for a logged-in user', async () => {
    const currentUser = {
      id: 'user-1', eco_score: 50, xp: 0, streak_days: 0,
      last_activity_date: null, total_co2_saved: 0,
    };
    const refreshUser = vi.fn();
    useAuth.mockReturnValue(createMockAuthValue({ currentUser, refreshUser }));
    base44.entities.FootprintRecord.create.mockResolvedValue({ id: 'record-1' });
    base44.auth.updateMe.mockResolvedValue({});

    const user = userEvent.setup();
    renderWithProviders(<Calculator />);

    await goToLastStep(user);
    await user.click(screen.getByRole('button', { name: /calculate results/i }));

    await waitFor(() => {
      expect(base44.entities.FootprintRecord.create).toHaveBeenCalledTimes(1);
    });
    const createPayload = base44.entities.FootprintRecord.create.mock.calls[0][0];
    expect(createPayload.user_id).toBe('user-1');
    expect(createPayload.transport_mode).toBe('car_petrol');

    expect(base44.auth.updateMe).toHaveBeenCalledTimes(1);
    const updatePayload = base44.auth.updateMe.mock.calls[0][0];
    expect(updatePayload.xp).toBe(25);
    expect(updatePayload.streak_days).toBe(1);

    expect(refreshUser).toHaveBeenCalled();
    expect(await screen.findByText('Your Results')).toBeInTheDocument();
  });

  it('shows a save error and keeps showing the computed results if saving fails', async () => {
    const currentUser = { id: 'user-1', eco_score: 50, xp: 0, streak_days: 0 };
    useAuth.mockReturnValue(createMockAuthValue({ currentUser, refreshUser: vi.fn() }));
    base44.entities.FootprintRecord.create.mockRejectedValue(new Error('Network error'));

    const user = userEvent.setup();
    renderWithProviders(<Calculator />);

    await goToLastStep(user);
    await user.click(screen.getByRole('button', { name: /calculate results/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent(/couldn't save your results/i);
    // The wizard stays on the last step (results screen only renders on full success).
    expect(screen.getByText('Step 6 of 6')).toBeInTheDocument();
  });

  it('returns to step 1 when Recalculate is clicked from the results screen', async () => {
    useAuth.mockReturnValue(createMockAuthValue({ currentUser: null }));
    const user = userEvent.setup();
    renderWithProviders(<Calculator />);

    await goToLastStep(user);
    await user.click(screen.getByRole('button', { name: /calculate results/i }));
    await screen.findByText('Your Results');

    await user.click(screen.getByRole('button', { name: /recalculate/i }));

    expect(screen.getByText('Step 1 of 6')).toBeInTheDocument();
  });
});
