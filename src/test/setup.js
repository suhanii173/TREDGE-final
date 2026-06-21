import '@testing-library/jest-dom/vitest';
import { afterEach, vi } from 'vitest';
import { cleanup } from '@testing-library/react';

// Unmount React trees after each test to avoid leaking DOM/state between
// tests, then yield one real macrotask tick so any timers a library
// scheduled during the just-unmounted render (e.g. input-otp's internal
// setTimeout(fn, 0) focus-tracking calls) get a chance to run against this
// test file's still-live jsdom window, instead of firing after the
// environment has already been torn down for the next file.
afterEach(async () => {
  cleanup();
  await new Promise((resolve) => setTimeout(resolve, 0));
});

// jsdom does not implement window.matchMedia. The app's useIsMobile hook
// (src/hooks/use-mobile.jsx) and some Radix UI primitives call it.
if (!window.matchMedia) {
  window.matchMedia = vi.fn().mockImplementation((query) => ({
    matches: false,
    media: query,
    onchange: null,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    addListener: vi.fn(), // deprecated, kept for older libs
    removeListener: vi.fn(), // deprecated, kept for older libs
    dispatchEvent: vi.fn(),
  }));
}

// jsdom does not implement scrollIntoView. AIChat and ScrollToTop call it.
if (!Element.prototype.scrollIntoView) {
  Element.prototype.scrollIntoView = vi.fn();
}

// jsdom does not implement ResizeObserver, used by some Radix UI primitives.
if (!window.ResizeObserver) {
  window.ResizeObserver = class ResizeObserver {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
}

// jsdom does not implement PointerEvent capture APIs used by Radix sliders.
if (!Element.prototype.hasPointerCapture) {
  Element.prototype.hasPointerCapture = vi.fn().mockReturnValue(false);
}
if (!Element.prototype.setPointerCapture) {
  Element.prototype.setPointerCapture = vi.fn();
}
if (!Element.prototype.releasePointerCapture) {
  Element.prototype.releasePointerCapture = vi.fn();
}

// jsdom does not implement document.elementFromPoint. The input-otp library
// (used by Register's verification step) polls it internally for caret positioning.
if (!document.elementFromPoint) {
  document.elementFromPoint = vi.fn().mockReturnValue(null);
}

// jsdom does not implement window.scrollTo. ScrollToTop.jsx calls it on every route change.
if (!window.scrollTo) {
  window.scrollTo = vi.fn();
}
