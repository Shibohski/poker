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
| 3 | Game loop: XP, hearts, streaks, path progress, mascot | ✅ done |
| 4 | Units 2–3 (Positions, Starting Hands) → MVP | ✅ done |
| 5 | Practice (spaced repetition), badges, simulated league, profile, settings | ✅ done |
| 6 | Unit 4: Pot Odds & Outs | ✅ done |
| 7 | Play a match vs a bot, with a coach | ✅ done |
| 8 | Units 5–6: Postflop Basics, Bluffing | ✅ done |
| 9 | Units 7–8: Reading Opponents, Bankroll & Mindset | ✅ done |

## Hosting (GitHub Pages)

`.github/workflows/deploy-pages.yml` checks, builds (with `BASE_PATH=/<repo>/`) and deploys to GitHub
Pages on every push to `main` or the dev branch, or by hand from the Actions tab. One-time setup in the
repo settings: **Pages → Source: GitHub Actions**, and allow the branch under **Environments →
github-pages → Deployment branches**. Pages on a private repo needs a paid GitHub plan.

## Stack

React 19 · TypeScript · Vite · Tailwind CSS 4 · React Router · Zustand + IndexedDB · Motion · vite-plugin-pwa · Vitest + Testing Library · Playwright · oxlint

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
  components/   shared UI (AppShell, Button, PlayingCard, RangeGrid, Bandit mascot, Confetti, icons)
  content/      curriculum outline, lesson content (units/*), content schema, concepts,
                baseline 6-max 100bb preflop charts (ranges/6max-100bb.ts)
  generators/   engine-backed exercise generators (seeded, always solvable)
  lesson/       lesson builder, grading, session state machine, LessonPlayer UI
  exercises/    one view per exercise type (multiple choice, pick best hand, …)
  game/         pure game rules: XP, levels, hearts, streak + freezes, daily goal, path unlocks, sounds,
                spaced repetition (srs.ts), badges, simulated league, backups, save migrations
  store/        Zustand progress store persisted to IndexedDB (localStorage / memory fallback)
  screens/      Onboarding, Path, Lesson, Practice, League, Profile, Settings, EngineLab (/dev/engine)
  styles/       Tailwind theme tokens (light + dark)
tests/e2e/      Playwright specs
```

## Strategy content

All preflop answers come from one data file, `src/content/ranges/6max-100bb.ts`: raise-first-in
ranges for every seat plus three facing-an-open spots (CO vs UTG, BTN vs CO, BB vs BTN). They are
**simplified baseline charts, not solver output** (no mixed strategies, the small blind never limps).
Tests enforce the invariants: UTG ⊂ HJ ⊂ CO ⊂ BTN, SB ⊂ BTN, 3-bet and call ranges never overlap.

Unit 4 (Pot Odds & Outs) is engine-graded too: outs are counted by dealing every unseen card and
comparing the two hands, hit chances are exact (`1 − (misses/unseen)…`) next to the rule-of-2-and-4
estimate, required equity is `bet ÷ (pot + 2 × bet)`, and call-or-fold spots compare exact turn equity
against the price, skipping spots closer than 4 points.

Unit 5 (Postflop Basics) generates flops and hands and classifies them from the cards: board texture
(dry, wet, paired, monotone; in-between flops are skipped so each question has one answer) and the
hand you hold (set, two pair, overpair, top pair, weaker pair, flush draw, nothing). Unit 6 (Bluffing)
generates break-even maths (`bet ÷ (pot + bet)`), bluff-or-give-up spots against a stated fold rate, and
nut-flush blocker questions. Strategy questions (c-bets, value vs protection, choosing bluffs) are
hand-written. Unit 7 (Reading Opponents) generates VPIP/PFR stats from non-overlapping bands for four player
types (the same types as the Play bots) and the matching adjustment. Unit 8 (Bankroll & Mindset)
generates buy-in and 20-buy-in-guideline questions in play chips, and closes with healthy-play
habits and a note on getting help if gambling stops being fun. Hand-written multiple-choice options are shuffled per lesson (`fixedOrder` keeps e.g.
Fold / Call in place).

Exercise types: multiple choice, pick the best hand, hand vs hand, build the hand, fold/call/raise at a
table, pick a seat, sort (drag or arrow buttons) and range picks. Each unit ends in a checkpoint; the
"Test out" button on a unit banner runs it with 3 lives and, if passed, completes that unit and all before it.

## Play vs a bot

Practice → **Play a match**: 5 hands of heads-up No-Limit Hold'em (100bb, reset every hand, play
chips only) against one of four rule-based bots that double as the classic player types: Kit (solid
regular), Pebble (rock), Gulp (calling station) and Blaze (maniac). `src/play/holdem.ts` is a pure
heads-up hand engine (blinds, min-raises, all-ins, uncalled bets, showdowns, split pots), tested with
random playouts for chip conservation. After every decision the coach (`src/play/coach.ts`) rates it
Good / OK / Mistake. Preflop it uses simplified heads-up guidelines on the Chen-formula hand
percentile; postflop it compares equity against a random hand (discounted when facing a bet) with the
pot odds. It's a rule of thumb, not a solver. A match earns 5 XP (+5 with no mistakes).

## Game rules

- **XP**: lesson 10, checkpoint 25, practice 5; perfect bonus +5/+10; +2 for every 5 correct answers in a row.
- **Daily goal** (10/20/30/50 XP, picked at onboarding) drives the **streak**. Every 7-day milestone earns a
  **streak freeze** (max 2), spent automatically on a missed day. Nothing can be bought.
- **Hearts**: 5 max, −1 per wrong lesson answer, +1 every 4 hours or per practice session. **Unlimited hearts**
  is one tap away: the top-bar hearts open a sheet with the switch, the out-of-hearts screen offers it (and
  the interrupted lesson carries on), and it's in Settings too.
- **Levels**: level 2 at 60 XP, each further level needs ×1.25 more.
- **Spaced repetition**: every concept has a memory half-life (`strength = 2^(−hours / halfLife)`);
  spaced correct answers double it, wrong answers halve it (4 hours to 60 days). Practice builds 10 questions
  from your weakest concepts; finished lessons whose skills fade show a dumbbell "review" node on the path.
- **Practice** never costs hearts and earns one back (+5 XP, +5 if perfect).
- **Badges**: 16 achievements (first lesson, flawless, streaks, units, night owl, comeback…).
- **Practice League**: a weekly table of you plus 14 simulated rivals with seeded personalities.
  Top 3 promote, bottom 3 demote through Penny → Nickel → Quarter → Silver → Gold → Diamond. XP only.
- **Reminders** (in-app): streak at risk, skills fading, out of hearts.
- Progress is saved locally in IndexedDB (the app asks the browser to persist storage). Settings can
  export/import a JSON backup; the welcome screen can restore one on a new device. Saves are versioned
  and migrated (`migrateProgress`).

## Poker engine

`src/engine` is framework-free TypeScript, so it can be reused by a future native app or server.

- **Evaluator**: scores 5–7 cards into one comparable integer, with a readable label and the best five cards. It's verified against all 2,598,960 five-card hands (exact category counts, 7,462 distinct values) and against a brute-force best-of-21 on 30k random 7-card hands.
- **Equity**: exact enumeration on the flop, turn and river; Monte Carlo preflop (20k runouts, ~50 ms).
- **Ranges**: the 169 hand classes, the 13×13 grid, and parsing and formatting of notation like `22+, A2s+, T9s-76s`.
- **Positions**: 6-max seats and acting order for preflop and postflop.

Try it at **`/dev/engine`** (a hidden developer page).
