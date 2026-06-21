import { describe, it, expect, vi, beforeEach } from 'vitest';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderWithProviders, createMockAuthValue } from '@/test/test-utils';
import AIChat from '@/pages/AIChat';

vi.mock('@/lib/AuthContext', () => ({
  useAuth: vi.fn(),
}));

vi.mock('@/api/base44Client', () => ({
  base44: {
    integrations: {
      Core: { InvokeLLM: vi.fn() },
    },
  },
}));

import { useAuth } from '@/lib/AuthContext';
import { base44 } from '@/api/base44Client';

describe('AI Coach (AIChat page)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useAuth.mockReturnValue(createMockAuthValue({ currentUser: { id: 'user-1', full_name: 'Eco Warrior' } }));
  });

  it('shows the initial greeting and suggested questions', () => {
    renderWithProviders(<AIChat />);

    expect(screen.getByText(/your personal sustainability coach/i)).toBeInTheDocument();
    const suggestionsGroup = screen.getByRole('group', { name: /suggested questions/i });
    expect(within(suggestionsGroup).getByText('How can I reduce my transport emissions?')).toBeInTheDocument();
  });

  it('sends a typed message via the Send button and displays the AI reply', async () => {
    base44.integrations.Core.InvokeLLM.mockResolvedValue('Try carpooling or cycling for short trips!');
    const user = userEvent.setup();
    renderWithProviders(<AIChat />);

    const input = screen.getByLabelText('Message TREDGE AI Coach');
    await user.type(input, 'How do I cut transport emissions?');
    await user.click(screen.getByRole('button', { name: /send message/i }));

    expect(await screen.findByText('How do I cut transport emissions?')).toBeInTheDocument();
    expect(await screen.findByText('Try carpooling or cycling for short trips!')).toBeInTheDocument();
    expect(base44.integrations.Core.InvokeLLM).toHaveBeenCalledTimes(1);
    expect(input).toHaveValue('');
  });

  it('sends a message when Enter is pressed (without Shift)', async () => {
    base44.integrations.Core.InvokeLLM.mockResolvedValue('Great question!');
    const user = userEvent.setup();
    renderWithProviders(<AIChat />);

    const input = screen.getByLabelText('Message TREDGE AI Coach');
    await user.type(input, 'Tell me a tip{Enter}');

    expect(await screen.findByText('Tell me a tip')).toBeInTheDocument();
    await waitFor(() => expect(base44.integrations.Core.InvokeLLM).toHaveBeenCalledTimes(1));
  });

  it('sends the suggestion text directly when a suggestion button is clicked', async () => {
    base44.integrations.Core.InvokeLLM.mockResolvedValue('A good eco score is above 70.');
    const user = userEvent.setup();
    renderWithProviders(<AIChat />);

    await user.click(screen.getByRole('button', { name: 'What is a good eco score?' }));

    expect(await screen.findByText('A good eco score is above 70.')).toBeInTheDocument();
    expect(base44.integrations.Core.InvokeLLM).toHaveBeenCalledWith(
      expect.objectContaining({ prompt: expect.stringContaining('What is a good eco score?') })
    );
  });

  it('shows a friendly fallback message instead of crashing when InvokeLLM fails', async () => {
    base44.integrations.Core.InvokeLLM.mockRejectedValue(new Error('Service unavailable'));
    const user = userEvent.setup();
    renderWithProviders(<AIChat />);

    const input = screen.getByLabelText('Message TREDGE AI Coach');
    await user.type(input, 'Hello there');
    await user.click(screen.getByRole('button', { name: /send message/i }));

    expect(await screen.findByText(/couldn't process that just now/i)).toBeInTheDocument();
    // The user's own message should still be visible even though the AI failed.
    expect(screen.getByText('Hello there')).toBeInTheDocument();
  });

  it('disables the Send button while the input is empty', () => {
    renderWithProviders(<AIChat />);

    expect(screen.getByRole('button', { name: /send message/i })).toBeDisabled();
  });

  it('shows a typing indicator while a request is in flight and clears it afterward', async () => {
    let resolveLLM;
    base44.integrations.Core.InvokeLLM.mockReturnValue(new Promise((resolve) => { resolveLLM = resolve; }));
    const user = userEvent.setup();
    renderWithProviders(<AIChat />);

    const input = screen.getByLabelText('Message TREDGE AI Coach');
    await user.type(input, 'Hi there');
    await user.click(screen.getByRole('button', { name: /send message/i }));

    expect(await screen.findByLabelText(/tredge ai is typing/i)).toBeInTheDocument();

    resolveLLM('All done!');
    await waitFor(() => {
      expect(screen.queryByLabelText(/tredge ai is typing/i)).not.toBeInTheDocument();
    });
    expect(screen.getByText('All done!')).toBeInTheDocument();
  });

  it('hides the suggestions group once the conversation has more than the greeting message', async () => {
    base44.integrations.Core.InvokeLLM.mockResolvedValue('Sure!');
    const user = userEvent.setup();
    renderWithProviders(<AIChat />);

    const input = screen.getByLabelText('Message TREDGE AI Coach');
    await user.type(input, 'Hi');
    await user.click(screen.getByRole('button', { name: /send message/i }));

    await waitFor(() => {
      expect(screen.queryByRole('group', { name: /suggested questions/i })).not.toBeInTheDocument();
    });
  });
});
