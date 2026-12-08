# Felt: learn poker, one hand at a time

A Duolingo-style, gamified web app for learning **No-Limit Texas Hold'em** (6-max cash, 100bb).
Bite-sized lessons, XP, streaks, hearts, and a learning path. Play money only: there are no purchases, no wagering, and no links to gambling sites.

It's a mobile-first **PWA**: open it in a phone browser and "Add to Home Screen" to install it. It works offline after the first load.

## Status

| Phase | What | State |
|---|---|---|
| 0 | Scaffold: theme, app shell, routing, PWA, test tooling | ✅ done |
| 1 | Poker engine: evaluator, equity, ranges, positions | next |
| 2 | Lesson player + Unit 1 (Hand Rankings) | |
| 3 | Game loop: XP, hearts, streaks, path progress, mascot | |
| 4 | Units 2–3 (Positions, Starting Hands) → MVP | |
| 5 | Practice (spaced repetition), badges, simulated league | |

## Stack

React 19 · TypeScript · Vite · Tailwind CSS 4 · React Router · Zustand + IndexedDB (Phase 3) · Motion · vite-plugin-pwa · Vitest + Testing Library · Playwright · oxlint

## Scripts

```bash
npm install
npm run dev          # dev server at http://localhost:5173
npm run check        # typecheck + lint + unit tests
npm run e2e          # builds, serves, and runs the Playwright smoke tests (phone viewport)
npm run build        # production build to dist/
node scripts/generate-icons.mjs   # re-render PWA icons from public/favicon.svg
```

## Layout

```
src/
  components/   shared UI (AppShell, Button, icons)
  content/      curriculum outline (units → lessons); exercises arrive in Phase 2
  screens/      Path (learning map) + placeholder screens
  styles/       Tailwind theme tokens (light + dark)
tests/e2e/      Playwright specs
```
