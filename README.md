# TREDGE — Track Your Tread 🌍

TREDGE is a full-stack carbon footprint awareness platform. It helps people understand, track, and reduce their personal environmental impact through a daily carbon calculator, an AI sustainability coach, gamified eco missions, a city-level leaderboard, and a personal 3D Earth that visually reflects your eco score.

## ✨ Features

- **Carbon Calculator** — a 6-step guided wizard (transport, energy, food, shopping, waste, water) that computes a daily CO₂ footprint and sustainability score using India-specific emission factors.
- **TREDGE AI Coach** — a conversational sustainability advisor powered by an LLM, with markdown-formatted responses and suggested starter questions.
- **Eco Missions** — bite-sized daily/weekly challenges that award XP and track completion, with category filters and streak/eco-score updates.
- **Dashboard** — a personal snapshot of eco score, XP, level, day streak, CO₂ saved, and recent footprint logs.
- **Leaderboard** — see how your XP stacks up against other users.
- **Living 3D Earth** — a rotating Three.js globe that visually "heals" as your eco score improves.
- **Authentication** — email/password and Google OAuth sign-in, with OTP email verification on signup.

## 🛠 Tech Stack

- **Frontend:** React 18 + Vite, React Router, Tailwind CSS, shadcn/ui (Radix primitives), Framer Motion
- **3D:** Three.js (custom WebGL canvas, OrbitControls)
- **Data/Auth:** [Base44 SDK](https://base44.com) (`@base44/sdk`) for entities, auth, and AI integration
- **Charts/Markdown:** Recharts, react-markdown
- **Testing:** Vitest + React Testing Library + jsdom

## 🚀 Getting Started

### Prerequisites
- Node.js 18+ and npm

### Install
```bash
npm install
```

### Run the dev server
```bash
npm run dev
```

### Build for production
```bash
npm run build
```
Output is written to `dist/`.

### Preview a production build locally
```bash
npm run preview
```

### Lint
```bash
npm run lint        # check
npm run lint:fix     # auto-fix
```

## 🧪 Testing

TREDGE uses [Vitest](https://vitest.dev) with [React Testing Library](https://testing-library.com/docs/react-testing-library/intro/) for component and integration tests.

```bash
npm test              # watch mode
npm run test:run       # single run (CI mode)
npm run test:ui        # Vitest's interactive UI
npm run test:coverage  # generate a coverage report
```

Test files live alongside the code they cover, under `__tests__/` directories (e.g. `src/pages/__tests__/Dashboard.test.jsx`). Shared test utilities (provider wrappers, mock factories) live in `src/test/`.

Current coverage includes: authentication (`AuthContext`), Login, Register (including OTP verification), `ProtectedRoute`, Dashboard, the Carbon Calculator (full multi-step flow, save/error paths), the AI Coach (send/receive, error fallback, typing indicator), Eco Missions (completion flow, double-submit guard), site navigation (`Navbar`, `ScrollToTop`), and the global `ErrorBoundary`.

## 📁 Project Structure

```
src/
├── api/              # Base44 SDK client setup
├── components/
│   ├── earth/        # 3D Earth canvas (Three.js)
│   ├── landing/       # Landing page sections
│   ├── layout/        # App shell, navbar
│   └── ui/            # shadcn/ui primitives
├── entities/          # (repo root) JSON entity schema definitions for Base44
├── hooks/             # Shared React hooks
├── lib/               # Auth context, app params, utils
├── pages/             # Route-level page components
└── test/              # Test setup and shared test utilities
```

## ♿ Accessibility

The app includes a skip-to-content link, labeled landmarks, `aria-pressed` state on toggle button groups, accessible loading/typing/status indicators, and keyboard-operable navigation. Decorative icons are marked `aria-hidden`.

## ⚡ Performance

Routes other than the landing page are code-split with `React.lazy`/`Suspense`, so heavier dependencies (Three.js for the Earth view, react-markdown for the AI Coach) are only downloaded when a user actually visits those pages.

## 🛡 Error Handling

A top-level `ErrorBoundary` catches unexpected render errors and shows a recoverable fallback screen instead of a blank page. Data-fetching and save flows across the app handle failures gracefully with in-page error messages rather than silent failures or stuck loading states.
