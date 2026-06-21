import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import ErrorBoundary from '@/components/ErrorBoundary';

function Bomb({ shouldThrow }) {
  if (shouldThrow) {
    throw new Error('Boom: something broke in a child component');
  }
  return <div>Everything is fine</div>;
}

describe('ErrorBoundary', () => {
  let consoleError;

  beforeEach(() => {
    vi.clearAllMocks();
    // The boundary intentionally logs caught errors; suppress that expected
    // noise (and React's own duplicate dev-mode logging) for clean test output.
    consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
    delete window.location;
    window.location = { href: '' };
  });

  it('renders children normally when no error occurs', () => {
    render(
      <ErrorBoundary>
        <Bomb shouldThrow={false} />
      </ErrorBoundary>
    );

    expect(screen.getByText('Everything is fine')).toBeInTheDocument();
    expect(screen.queryByText('Something went wrong')).not.toBeInTheDocument();
  });

  it('renders the fallback UI instead of crashing when a child throws', () => {
    render(
      <ErrorBoundary>
        <Bomb shouldThrow={true} />
      </ErrorBoundary>
    );

    expect(screen.getByRole('alert')).toBeInTheDocument();
    expect(screen.getByText('Something went wrong')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /reload tredge/i })).toBeInTheDocument();
    expect(screen.queryByText('Everything is fine')).not.toBeInTheDocument();
  });

  it('logs the caught error for debugging', () => {
    render(
      <ErrorBoundary>
        <Bomb shouldThrow={true} />
      </ErrorBoundary>
    );

    expect(consoleError).toHaveBeenCalledWith(
      'TREDGE crashed:',
      expect.objectContaining({ message: expect.stringContaining('Boom') }),
      expect.anything()
    );
  });

  it('resets error state and navigates home when Reload is clicked', async () => {
    const user = userEvent.setup();
    render(
      <ErrorBoundary>
        <Bomb shouldThrow={true} />
      </ErrorBoundary>
    );

    await user.click(screen.getByRole('button', { name: /reload tredge/i }));

    expect(window.location.href).toBe('/');
  });
});
