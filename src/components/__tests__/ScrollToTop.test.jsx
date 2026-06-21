import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Routes, Route, Link, useNavigate } from 'react-router-dom';
import ScrollToTop from '@/components/ScrollToTop';

function Page({ to, label }) {
  return (
    <div>
      <ScrollToTop />
      <Link to={to}>{label}</Link>
      <div id="section-2" />
    </div>
  );
}

describe('ScrollToTop', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    window.scrollTo = vi.fn();
  });

  it('scrolls to top after a PUSH navigation (e.g. clicking a link to a new page)', async () => {
    const user = userEvent.setup();

    render(
      <MemoryRouter initialEntries={['/page-one']}>
        <Routes>
          <Route path="/page-one" element={<Page to="/page-two" label="Go to page two" />} />
          <Route path="/page-two" element={<Page to="/page-one" label="Go back" />} />
        </Routes>
      </MemoryRouter>
    );

    // The initial render is reported as a POP by React Router, so ScrollToTop
    // intentionally skips it (avoids fighting the browser's native scroll
    // restoration on refresh/back-forward). Confirm that baseline first.
    expect(window.scrollTo).not.toHaveBeenCalled();

    await user.click(screen.getByText('Go to page two'));

    expect(window.scrollTo).toHaveBeenCalledWith({ top: 0, left: 0, behavior: 'instant' });
  });

  it('does not scroll to top on POP navigation (browser back/forward)', () => {
    let navigate;
    function Capture() {
      navigate = useNavigate();
      return null;
    }

    render(
      <MemoryRouter initialEntries={['/page-one', '/page-two']} initialIndex={1}>
        <Capture />
        <Routes>
          <Route path="/page-one" element={<Page to="/page-two" label="Go to page two" />} />
          <Route path="/page-two" element={<Page to="/page-one" label="Go back" />} />
        </Routes>
      </MemoryRouter>
    );

    vi.clearAllMocks();
    act(() => {
      navigate(-1); // simulates a POP (back) navigation
    });

    expect(window.scrollTo).not.toHaveBeenCalled();
  });

  it('scrolls a hash target into view instead of scrolling to top when the URL has a hash', () => {
    vi.useFakeTimers();

    render(
      <MemoryRouter initialEntries={['/page-one#section-2']}>
        <Routes>
          <Route path="/page-one" element={<Page to="/page-two" label="Go to page two" />} />
        </Routes>
      </MemoryRouter>
    );

    vi.advanceTimersByTime(60);

    expect(window.scrollTo).not.toHaveBeenCalled();
    vi.useRealTimers();
  });
});
