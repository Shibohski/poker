# Felt: learn poker, one hand at a time

A Duolingo-style, gamified web app for learning **No-Limit Texas Hold'em** (6-max cash, 100bb).
Bite-sized lessons, XP, streaks, hearts, and a learning path. Play money only: there are no purchases, no wagering, and no links to gambling sites.

It's a mobile-first **PWA**: open it in a phone browser and "Add to Home Screen" to install it. It works offline after the first load.

## Status

| Phase | What | State |
|---|---|---|
| 0 | Scaffold: theme, app shell, routing, PWA, test tooling | ✅ done |
| 1 | Poker engine: evaluator, equity, ranges, positions | ✅ done |
| 2 | Lesson player + Unit 1 (Hand Rankings) | ✅ done |
| 3 | Game loop: XP, hearts, streaks, path progress, mascot | next |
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
  engine/       pure-TS poker engine (no React): cards, seeded RNG, hand evaluator,
                showdown, equity (exact + Monte Carlo), range notation, 6-max positions
  components/   shared UI (AppShell, Button, PlayingCard, RangeGrid, icons)
  content/      curriculum outline, lesson content (units/*), content schema, concepts
  generators/   engine-backed exercise generators (seeded, always solvable)
  lesson/       lesson builder, grading, session state machine, LessonPlayer UI
  exercises/    one view per exercise type (multiple choice, pick best hand, …)
  screens/      Path (learning map), EngineLab (/dev/engine playground) + placeholders
  styles/       Tailwind theme tokens (light + dark)
tests/e2e/      Playwright specs
```

## Poker engine

`src/engine` is framework-free TypeScript, so it can be reused by a future native app or server.

- **Evaluator**: scores 5–7 cards into one comparable integer, with a readable label and the best five cards. It's verified against all 2,598,960 five-card hands (exact category counts, 7,462 distinct values) and against a brute-force best-of-21 on 30k random 7-card hands.
- **Equity**: exact enumeration on the flop, turn and river; Monte Carlo preflop (20k runouts, ~50 ms).
- **Ranges**: the 169 hand classes, the 13×13 grid, and parsing and formatting of notation like `22+, A2s+, T9s-76s`.
- **Positions**: 6-max seats and acting order for preflop and postflop.

Try it at **`/dev/engine`** (a hidden developer page).
