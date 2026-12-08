# Plan: "Felt" — a gamified Texas Hold'em learning app (Duolingo-style)

## Context

You want to learn to play No-Limit Texas Hold'em well. You know the basic rules but play by feel, so the app should drill the strategy fundamentals through short, game-like lessons rather than long reading. The repo (`shibohski/poker`) is empty apart from a README, so this is a greenfield build on branch `claude/great-davinci-ka3ljj`.

**Decisions from your answers**

| Topic | Decision |
|---|---|
| Platform | Mobile-first web app, installable as a PWA |
| Stack | I recommend one (below) |
| Level | Knows the rules, so a fast refresher and then a strategy focus |
| Variant / format | NLHE only, 6-max cash games (100bb) first |
| Money | Learning only. Chips exist only inside lessons: no purchases, no wagering, no gambling-site links |
| Accounts | Local-only (IndexedDB) for MVP; cloud sync in v2 |
| Leagues | Simulated weekly league against rival "bots" |
| Style | Playful, felt green + gold, chunky buttons, celebratory animation |
| Mascot | Original animal mascot (proposal: **Bandit**, a poker-faced raccoon; the mask is the pun) |
| Monetization | None. Everything unlocked, and hearts can be switched off |
| MVP scope | Lean: path map, 3 units, about 6 exercise types, XP, streaks, hearts, hand evaluator |

---

## 1. Tech stack & project structure

**Stack**
- **React 18 + TypeScript + Vite**: fast dev loop, strict typing for the poker engine.
- **Tailwind CSS**: quick theming for the chunky Duolingo-style UI. Nunito font self-hosted via `@fontsource` so it works offline.
- **Zustand** for state, with `persist` writing to **IndexedDB** (`idb-keyval`). Persisted state carries a schema `version` and migrations.
- **React Router**: Path, Lesson, Practice, League, Profile.
- **Framer Motion**: mascot moods, the XP burst, the correct/incorrect sheet.
- **@dnd-kit**: drag-and-drop exercises, each with a tap-to-select fallback for accessibility.
- **vite-plugin-pwa**: offline caching, install prompt, manifest.
- **Vitest + Testing Library** for unit and component tests, **Playwright** (pre-installed) for end-to-end tests and phone-size screenshots.
- No backend in the MVP. The engine and content are plain TS modules, so they can be reused later by a React Native/Capacitor app or a server.

**Structure**
```
src/
  engine/          # pure TS, no React; fully unit-tested
    cards.ts       # Card type, parse "As"/"Td", deck, seeded RNG (mulberry32)
    evaluator.ts   # 5- and 7-card evaluation → comparable score + label + best five
    compare.ts     # winners/split pots among N hands on a board
    equity.ts      # exact enumeration (flop/turn/river), Monte Carlo (preflop)
    ranges.ts      # 13×13 grid, notation parser ("22+, A2s+, KTo+"), combos
    positions.ts   # 6-max seats, action order preflop/postflop
  content/
    schema.ts      # Unit / Lesson / ExerciseSpec types
    concepts.ts    # concept IDs used for spaced repetition
    ranges/6max-100bb.ts   # baseline open/3-bet charts (single source of truth)
    units/unit1-hand-rankings.ts, unit2-positions.ts, unit3-starting-hands.ts
  generators/      # procedural exercise builders (engine-backed, seeded)
  exercises/       # one React component per exercise type + shared shell
  game/            # xp.ts, hearts.ts, streak.ts, levels.ts, srs.ts, badges.ts, league.ts
  store/           # progressStore.ts (Zustand + IndexedDB persist + migrations)
  screens/         # Onboarding, Path, Lesson, LessonComplete, Practice, League, Profile, Settings
  components/      # Button, ProgressBar, PlayingCard (SVG), Table (seat diagram), Mascot, Sheet
  styles/          # Tailwind theme tokens
tests/e2e/         # Playwright specs
```

## 2. Curriculum map (units → lessons)

Each lesson has about 8–12 exercises and takes 3–5 minutes. Missed items re-queue at the end of the lesson. Each unit ends in a **Checkpoint** that can be "tested out" of. All content is 6-max NLHE cash at 100bb.

**MVP (Units 1–3)**
1. **Hand Rankings (refresher)**
   1.1 The ladder: the order of the 9 categories (plus royal flush)
   1.2 Best 5 of 7: building the best hand from hole cards and board
   1.3 Kickers, ties & split pots
   1.4 Reading the board: "what's the nuts?"
   1.5 Checkpoint
2. **Positions & Betting Rounds**
   2.1 Seat names: UTG, HJ, CO, BTN, SB, BB
   2.2 Who acts when: preflop vs postflop order
   2.3 Why position = information = money
   2.4 Betting vocabulary: limp, open, 3-bet, c-bet, sizing basics
   2.5 Checkpoint
3. **Starting Hands**
   3.1 Hand families & 169 notation: pairs, suited, offsuit, broadways, connectors
   3.2 Opening ranges by position (baseline charts)
   3.3 Facing an open: fold / call / 3-bet basics
   3.4 Domination, suitedness myths, "trouble hands" (KJo, A9o)
   3.5 Checkpoint

**v2 (Units 4–8)**
4. Pot Odds & Outs: counting outs, rule of 2 & 4, pot odds vs equity
5. Postflop Basics: board texture, c-betting, value vs protection
6. Bluffing & Semi-bluffing: fold equity, good bluff candidates, blockers
7. Reading Opponents: player types (Rock, Maniac, Calling Station, TAG), sizing tells, HUD-free reads
8. Bankroll & Mindset: variance, tilt, discipline, framed around play money and practice

**Later**: tournament track (stack depth, push/fold, ICM basics), possibly Omaha.

## 3. Lesson / exercise types

Every exercise carries `concepts[]` tags (used by spaced repetition) and an explanation shown after the answer. Exercises are **authored** (static, hand-written) or **generated** (engine-backed, seeded, so practice never runs out). Generated answers come from the evaluator or the range charts, never hand-typed.

| Type | MVP | Description |
|---|---|---|
| Multiple choice | ✅ | Text or card-image options |
| Pick the best hand | ✅ | 2–4 hands on one board; tap the winner (engine-graded, split pots possible) |
| Hand vs hand | ✅ | "Who wins on this runout?" / "Who's ahead on the flop?" |
| Build the hand | ✅ | Tap the 5 cards that make the best hand from 7 |
| Fold / Call / Raise | ✅ | Table diagram with position, action to you and your cards; answer from the chart |
| Rank / sort (drag-and-drop) | ✅ | Drag hand categories or seats into order (dnd-kit, with tap fallback) |
| Range grid | ✅ (Unit 3) | Tap cells of the 13×13 grid to mark an opening range |
| Outs / pot-odds input | v2 | Numeric answer, or "call or fold given these odds" |
| Equity slider | v2 | Estimate your % vs a hand or range |
| Mini play-vs-bot | v2 | Play 5 hands against a bot with coaching after each decision |

## 4. Gamification

- **XP**: 10 per lesson, +5 for a perfect run, +2 per 5-in-a-row combo; Checkpoint 25; Practice 5–10.
- **Levels**: derived from total XP with a gently rising curve (e.g. L1=0, L2=60, ×1.25 per level).
- **Daily goal**: pick 10/20/30/50 XP; a ring on the Path header fills up.
- **Streak**: increments on any day the daily goal is met (local time). A **streak freeze** is earned at each 7-day milestone (max 2 held) and applied automatically on a missed day. There's no currency to buy freezes.
- **Hearts**: 5 max, −1 per wrong answer in a lesson, +1 every 4h, or refill by completing a Practice session (earned, never paid). Can be turned off in Settings. Practice never costs hearts.
- **Path / skill map**: a winding vertical path of lesson nodes per unit, with unit banners, locked/current/done states and a checkpoint "trophy" node. A "Jump here" test-out on each unit suits your level.
- **Badges** (MVP+): First Hand, Perfect Lesson, 7/30-day streak, Unit Complete ×3, Night Owl, Comeback (streak restored).
- **Simulated league** (MVP+): a weekly bracket of you plus 14 rival players with seeded names, avatars and XP curves (steady grinders, weekend bursters, slackers) that grow in real time. Top 3 promote, bottom 3 demote. Tiers: Penny → Nickel → Quarter → Silver → Gold → Diamond (no money implied).
- **Reminders**: in-app nudges (streak at risk, review due). Web push is optional and limited on iOS (installed PWA, iOS 16.4+ only), so it's a v2 stretch goal.
- **Feedback juice**: correct/incorrect bottom sheet, mascot reactions, sound effects (toggleable), a confetti + XP count-up on lesson complete.

## 5. Spaced repetition

- **In-lesson**: missed exercises re-queue at the end of the lesson (Duolingo behavior).
- **Across lessons**: a per-concept memory model based on Duolingo's half-life regression, simplified:
  `strength = 2^(−hoursSinceLastSeen / halfLifeHours)`. A correct answer multiplies half-life ×2 (cap 60 days); a wrong answer multiplies it ×0.5 (floor 4h).
- **Practice tab**: builds a 10-exercise session from the weakest concepts, using generators where possible and falling back to authored items tagged with that concept.
- **Path nodes** for completed lessons show a "cracked" state when their concepts decay below 0.5, prompting review.
- The model lives in `game/srs.ts` and has pure unit tests with time injected.

## 6. Poker engine

- **Cards**: compact ints (0–51) internally, string I/O (`"As"`, `"Td"`). Seeded RNG for reproducible exercises and tests.
- **Evaluator**: a 5-card scorer producing a single comparable number (`category << 20 | kickers`), with 7-card evaluation as the best of the 21 combos. Returns `{score, category, bestFive, label}` (e.g. "Two Pair, Kings and Sevens"). Simple and readable rather than lookup-table tricks; fast enough (around 1M evals/sec) for browser Monte Carlo. If it's ever too slow, move it to a Web Worker.
- **Compare**: N players on a board, returning winners (ties produce split pots).
- **Equity**: exact enumeration when ≤2 cards are to come (990 runouts heads-up on the flop); Monte Carlo (10k iterations) preflop; hand vs range supported for v2.
- **Ranges**: 13×13 grid model, notation parser/serializer, combo counts (6/4/12), and baseline 6-max 100bb open/3-bet charts in a single data file, labeled "simplified baseline, not solver output".
- **Bots (v2)**: rule-based, driven by hand-strength bucket + pot odds + position, with personality knobs (tightness, aggression, bluff rate) that double as Unit 7's player types.

## 7. Data model (TypeScript, abridged)

```ts
// Content (static, in code)
type Unit   = { id; title; description; color; lessons: Lesson[] };
type Lesson = { id; unitId; title; tips?: TipCard[]; exercises: ExerciseSpec[]; kind: 'lesson'|'checkpoint' };
type ExerciseSpec =
  | { type:'multipleChoice'; prompt; options; answerIndex; explanation; concepts }
  | { type:'pickBestHand'; gen: GenParams | fixed: {board; hands}; concepts }
  | { type:'actionDecision'; position; facing:'unopened'|'open'|...; hand; concepts } // answer from chart
  | { type:'buildHand' | 'handVsHand' | 'sort' | 'rangeGrid'; ... };

// Progress (persisted in IndexedDB, versioned)
type Progress = {
  version: number;
  profile: { name; dailyGoalXp; heartsEnabled; soundOn; fourColorDeck; createdAt };
  xp: { total; byDay: Record<'YYYY-MM-DD', number> };
  streak: { current; longest; lastGoalDate; freezes };
  hearts: { count; lastRefillAt };
  lessons: Record<lessonId, { completions; bestAccuracy; lastCompletedAt }>;
  concepts: Record<conceptId, { halfLifeH; lastSeenAt; correct; wrong }>;
  badges: Record<badgeId, earnedAt>;
  league: { weekId; tier; rivals: { id; name; avatar; seed; style }[]; history };
};
```
Backups: Settings has **Export / Import progress (JSON)**, and the app calls `navigator.storage.persist()` to reduce browser eviction of IndexedDB data.

## 8. Screens (wireframes)

```
PATH (home)                    LESSON: Fold/Call/Raise          LESSON COMPLETE
┌───────────────────────┐      ┌───────────────────────┐        ┌───────────────────────┐
│🔥 6  ❤️ 5  ◎ 20/30 XP │      │ ✕  ▓▓▓▓▓▓░░░░   ❤️ 4  │        │   🦝 (celebrating)     │
│ UNIT 2 · Positions    │      │ You're on the BUTTON. │        │   Lesson complete!    │
│        (✓)            │      │ Folded to you.        │        │  ┌─────┐┌─────┐┌────┐ │
│     (✓)               │      │   [table: seats, you  │        │  │+15XP││ 92% ││4:10│ │
│        (▶) ← current  │      │    highlighted]       │        │  └─────┘└─────┘└────┘ │
│     (🔒)              │      │     [K♠] [9♦]         │        │  🔥 streak 7 days!    │
│        (🏆) checkpoint│      │ [FOLD] [CALL] [RAISE] │        │    [ CONTINUE ]       │
│ [Path][Practice][🏆][👤]│    │ ───── ✅ Nice! K9o is │        └───────────────────────┘
└───────────────────────┘      │ a BTN open. [CONTINUE]│
                               └───────────────────────┘
PRACTICE: weakest concepts list + "Start review" · LEAGUE: weekly table (15 rows, promo/demo zones,
countdown) · PROFILE: level, total XP, 7-day XP bar chart, streak calendar, badges · SETTINGS: daily
goal, hearts on/off, sound, 4-color deck, export/import, reset.
```

## 9. Visual design

- Palette tokens: felt green `#0F7A4F` (primary), deep felt `#0A5A3A`, gold `#F5B82E` (XP/accents), cream `#FFF8EC` background, a coral red for errors and a teal for success, plus a dark-mode variant.
- Chunky buttons (3D bottom border, press-down animation), rounded 16px cards, generous touch targets (≥44px).
- **PlayingCard** is a custom SVG (no licensed art). An optional **4-color deck**, and suits always show their symbol, never color alone.
- **Bandit the raccoon**: an original SVG with 5 moods (idle, thinking, happy, sad, celebrate) animated with Framer Motion. It's deliberately distinct from Duolingo's owl.

## 10. Phased roadmap

Each phase ends with: typecheck + unit tests + Playwright smoke run, phone-size (390×844) screenshots sent to you, and a commit/push to `claude/great-davinci-ka3ljj`. I stop for your OK before starting the next phase.

| Phase | Deliverable | What you'll see |
|---|---|---|
| **0. Scaffold** | Vite/React/TS/Tailwind, theme tokens, PWA manifest, router with empty screens, lint/typecheck/test scripts | The app shell running with themed nav |
| **1. Poker engine** | cards, evaluator, compare, equity, ranges, positions + tests; a hidden `/dev/engine` playground | Test report (incl. exhaustive 5-card frequency check); a playground that evaluates any hand |
| **2. Lesson player** | Exercise shell, answer sheet, re-queue of misses, 4 types (MC, pick-best, hand-vs-hand, build-hand), Unit 1 content | Playing a full Unit 1 lesson |
| **3. Game loop** | Progress store (IndexedDB), XP, levels, hearts, streak + freezes, daily goal, Path map, LessonComplete, mascot, onboarding | End-to-end: pick a goal → do a lesson → XP/streak update → reload persists |
| **4. Units 2–3** | Table/seat component, fold/call/raise, sort (dnd), range-grid exercises, baseline charts, Units 2–3 content, checkpoints + test-out | **MVP complete**: 3 full units |
| **5. MVP+** | Practice/SRS, badges, simulated league, Profile stats, Settings, export/import, in-app reminders | The full Duolingo-style loop |
| **v2** | Units 4–8, play-vs-bot, equity calculator tool, accounts + cloud sync (Supabase), web push, tournament track, optional Capacitor native wrapper | — |

## 11. Risks & mitigations

- **Strategy accuracy**: wrong poker advice is worse than none. Charts live in one data file, labeled "baseline", with invariant tests (e.g. every hand in a UTG open is also in the BTN open). Exercise answers derive from data, not prose. I'll flag lines where a simplification is debatable.
- **Content volume is the bottleneck**: about 15 lessons × 10 exercises. Generators supply most items; authored items cover the concepts.
- **Evaluator bugs**: exhaustive test over all 2,598,960 five-card hands against known category counts, plus known equities (AA vs KK ≈ 82%, AKs vs QQ ≈ 46%) within tolerance.
- **Browser storage loss / iOS PWA limits**: `storage.persist()`, JSON export/import, and cloud sync in v2.
- **Gamification dark patterns**: no currency or paywall, hearts can be toggled off, freezes are earned.
- **Simulated league feels fake**: seeded rival personalities with realistic daily curves; clearly labeled "practice league".
- **Gambling adjacency**: no real money, no casino links, play-money framing, and a responsible-play note in Unit 8.

## 12. Open questions (non-blocking; I'll use the defaults unless you say otherwise)

1. **Mascot**: Bandit the raccoon OK? (Alternatives: a card-shark shark, an owl is excluded.)
2. **Table size**: 6-max (default) vs 9-handed full ring for position lessons.
3. **Hosting**: to install it on your phone you need a URL. GitHub Pages from this repo (default, free) vs Vercel/Netlify. Until then I run it locally and send screenshots.
4. **App name**: working title "Felt".

## Verification (per phase and overall)

- `npm run typecheck`, `npm run lint`, `npm test` (Vitest: engine, game logic, SRS, store migrations, exercise components).
- `npx playwright test --trace off`: smoke specs that onboard, complete a lesson, check XP/streak/hearts, and reload to confirm persistence. Screenshots at 390×844, plus desktop.
- `npm run build && npm run preview` to confirm the PWA manifest and service worker register, and that it works offline after the first load.
- After each phase, a short summary of what works, what's stubbed, and screenshots, then I wait for your go-ahead.
