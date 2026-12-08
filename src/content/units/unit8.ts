import type { ItemSource } from '../schema'
import { again, mc, sortOf, tip } from './helpers'

/** Unit 8: Bankroll & Mindset. Play chips only; ends with healthy-play habits. */

const V = ['mind.variance']
const B = ['mind.bankroll']
const T = ['mind.tilt']
const D = ['mind.discipline']

const resultsOriented = mc(
  'u8-results',
  V,
  'What is "results-oriented thinking"?',
  ['Judging a decision by how it turned out instead of by its quality', 'Setting goals for each session', 'Tracking your results', 'Playing only for wins'],
  'A good call can lose and a bad call can win. Judge the decision with what you knew at the time.',
)
const favourite = mc(
  'u8-favourite',
  V,
  'You get all your chips in as an 80% favourite and lose. Your play was…',
  ["Good: you'll win that spot 4 times in 5", 'A mistake, because you lost', 'Lucky', 'Impossible to judge'],
  'The decision was right. One result in five goes the other way, and this was one of them.',
)
const whyRoll = mc(
  'u8-why-roll',
  B,
  'Why keep at least 20 buy-ins for the stakes you play?',
  ["So normal losing streaks don't wipe you out", 'To win faster', 'Because the rules require it', 'To bluff more'],
  'Even winning players lose several buy-ins in a row sometimes. A deep bankroll rides that out.',
)
const tiltSign = mc(
  'u8-tilt-sign',
  T,
  'Which is a sign you are on tilt?',
  ["Playing hands you'd normally fold, to win chips back", 'Taking a short break', 'Folding a weak hand', 'Reviewing a hand after the session'],
  'Tilt shows up as looser, angrier play aimed at getting even.',
)
const limits = mc(
  'u8-limits',
  D,
  'Before a session, a disciplined player sets…',
  ['A time limit and a loss limit', 'A target to double their chips', 'Nothing: limits spoil the fun', 'The biggest stakes they can find'],
  'Decide when you will stop before emotions are involved.',
)

export const unit8: Record<string, ItemSource[]> = {
  u8l1: [
    tip('u8l1-tip', 'Variance', 'Even the best play loses often in the short run. An 80% favourite still loses one time in five. Judge your decisions, not the results.'),
    mc(
      'u8l1-aakk',
      V,
      'Pocket aces vs pocket kings, all-in before the flop. Roughly how often do the kings win?',
      ['About 1 time in 5 (≈18%)', 'Never', 'About half the time', 'About 1 time in 100'],
      'Aces win about 82%. The kings still get there about 18% of the time, often enough to see it many times.',
    ),
    favourite,
    resultsOriented,
    mc(
      'u8l1-streak',
      V,
      'A player wins three sessions in a row by calling with bad odds. This proves…',
      ['Nothing: three sessions is a tiny sample', 'Calling with bad odds is good', 'They are a winning player', 'The maths is wrong'],
      'Short-term results are mostly luck. Bad calls lose chips over thousands of hands.',
    ),
    mc(
      'u8l1-losing-week',
      V,
      'Why do strong players still have losing weeks?',
      ['Variance: luck dominates small samples', 'They forget how to play', 'The cards are rigged', 'Strong players never lose'],
      'Skill shows over many hands. Over a week, luck can swamp it.',
    ),
    mc(
      'u8l1-review',
      V,
      'The best way to review a hand you lost?',
      ['Ask if the decision was right with what you knew then', 'Count how many chips you lost', 'Blame the river card', 'Change your whole strategy'],
      'Separate the decision from the outcome. That is how you learn.',
    ),
    mc(
      'u8l1-flips',
      V,
      'You are all-in on a 50/50 coin flip ten times and lose seven of them. That is…',
      ['Not unusual: streaks like that happen', 'Proof you are unlucky', 'Proof the game is rigged', 'Impossible'],
      'Losing 7 or more of 10 fair flips happens about 17% of the time, roughly 1 in 6.',
    ),
    mc(
      'u8l1-downswing',
      V,
      'You play well but lose ten buy-ins over a week. The best response?',
      ['Review a few key hands, then keep playing your best game', 'Move up in stakes to win it back fast', 'Play far more hands to catch up', 'Quit forever'],
      "Check your decisions honestly. If they were good, the losses were variance: stay the course, and drop down in stakes if the bankroll needs it.",
    ),
  ],
  u8l2: [
    tip('u8l2-tip', 'Bankroll basics', "A bankroll is the chips set aside for poker. A common cash-game guideline is at least 20 buy-ins of 100 big blinds for the stakes you play. Felt is play chips only, but the habit is the same."),
    { kind: 'gen', gen: 'buyInCount', count: 3 },
    whyRoll,
    { kind: 'gen', gen: 'stakeForRoll', count: 3 },
    mc(
      'u8l2-move-down',
      B,
      'After a downswing your bankroll drops below 20 buy-ins. A disciplined player…',
      ['Moves down in stakes until it recovers', 'Moves up to win it back faster', 'Keeps playing the same and hopes', 'Adds more money mid-session'],
      'Moving down protects the bankroll and lowers the pressure.',
    ),
    mc(
      'u8l2-chasing',
      B,
      'Should you top up mid-session to chase losses?',
      ['No: stick to the limit you set before playing', 'Yes, until you are even', 'Only if you feel lucky', 'Yes, at bigger stakes'],
      'Chasing losses is how a bad day turns into a disaster.',
    ),
  ],
  u8l3: [
    tip('u8l3-tip', 'Tilt', 'Tilt is emotion steering your decisions: after a bad beat, a long losing run or a needling opponent. Spotting it early is the skill.'),
    tiltSign,
    mc(
      'u8l3-bad-beat',
      T,
      'You just lost a big pot to a lucky river. The best next step?',
      ['Take a short break before the next hand', 'Raise the next hand to win it back', 'Move up in stakes', 'Tell the table how bad they are'],
      'A few minutes away resets your head before the next decision.',
    ),
    mc(
      'u8l3-stop-loss',
      T,
      'What is a "stop-loss"?',
      ['A loss limit for a session: when you hit it, you stop', 'A bet that stops opponents', 'Folding every hand', 'A type of all-in'],
      'Setting it in advance takes the decision away from your tilted self.',
    ),
    mc(
      'u8l3-angry',
      T,
      'You feel angry at an opponent who keeps raising you. A good response?',
      ['Notice it, slow down and stick to your normal ranges', 'Call every raise to show them', 'Re-raise every hand', 'Play every hand against them'],
      'Naming the feeling is the first step to not acting on it.',
    ),
    mc(
      'u8l3-win-back',
      T,
      'Why is "winning it back" a dangerous goal?',
      ['It pushes you into bigger risks and worse decisions', "It isn't: it keeps you focused", 'It makes you too tight', 'It has no effect'],
      'The chips are gone. The only question is the best decision now.',
    ),
    mc(
      'u8l3-tired',
      T,
      'Playing tired, hungry or after a few drinks…',
      ['Lowers your decision quality: skip the session', 'Makes you more creative', 'Has no effect', 'Helps you bluff'],
      'Your best poker needs a clear head.',
    ),
    sortOf(
      'u8l3-sort',
      T,
      'Put these steps after a bad beat in order',
      ['Notice the feeling', 'Take a breath or a short break', 'Ask: am I still playing my best?', 'Continue, or stop for the day'],
      'First',
      'Last',
      'Notice, pause, check yourself honestly, then decide. Stopping is always a fine choice.',
    ),
    mc(
      'u8l3-prevent',
      T,
      'Which habit helps prevent tilt?',
      ['Deciding in advance when you will stop', 'Playing longer sessions', 'Playing several tables when upset', 'Never taking breaks'],
      'Pre-set limits make the decision before emotions can.',
    ),
  ],
  u8l4: [
    tip(
      'u8l4-tip',
      'Play money, real habits',
      'Felt uses play chips only: there is nothing to buy and nothing to win. If you ever play for real money, set limits first, never chase losses, and treat it as entertainment that costs money. If gambling stops being fun, or worries you or people close to you, take a break and talk to someone. Many countries have free, confidential gambling helplines.',
    ),
    limits,
    mc(
      'u8l4-selection',
      D,
      'What does "game selection" mean?',
      ['Choosing games and opponents where you have an edge', 'Picking the biggest game available', 'Playing only your favourite hands', 'Choosing a lucky seat'],
      'Where you sit matters as much as how you play.',
    ),
    mc(
      'u8l4-study',
      D,
      'A good study habit?',
      ['Review a few hands after each session', 'Never look back', 'Only study after losing', 'Memorise one chart and stop'],
      'A little review often beats a lot of review rarely.',
    ),
    mc(
      'u8l4-boredom',
      D,
      "You're bored and playing far more hands than usual. That's…",
      ['A leak: boredom pulls you into bad spots', 'Fine: action is fun', 'A good way to win more', 'A smart adjustment'],
      'Patience is part of the game. If you are bored, take a break.',
    ),
    mc(
      'u8l4-plan',
      D,
      'Which plan is the healthiest?',
      ["Stop at your preset time or loss limit, win or lose", "Keep playing until you're even", 'Play until your chips run out', 'Double your stakes after every loss'],
      'Limits you set in advance protect you on bad days.',
    ),
    mc(
      'u8l4-warning',
      D,
      'Which is a warning sign that gambling is becoming a problem?',
      ['Chasing losses or hiding how much you play', 'Studying hands after a session', 'Playing with play chips', 'Taking regular breaks'],
      'Chasing, hiding and borrowing are classic warning signs. Take them seriously.',
    ),
    mc(
      'u8l4-help',
      D,
      'What should you do if gambling stops being fun?',
      ['Take a break and talk to someone you trust or a support line', 'Play bigger to make it exciting', 'Keep it secret', 'Borrow to keep playing'],
      'Stepping away is a strength. Support lines are free and confidential.',
    ),
    mc(
      'u8l4-edge',
      D,
      'Where does a long-term edge in poker come from?',
      ['Good decisions repeated over many hands', 'Lucky streaks', 'Playing every hand', 'Bluffing the most'],
      "Everything in Felt builds toward this: good decisions, again and again.",
    ),
  ],
  u8cp: [
    { kind: 'gen', gen: 'buyInCount', count: 1 },
    { kind: 'gen', gen: 'stakeForRoll', count: 2 },
    again(resultsOriented, 'u8cp'),
    again(favourite, 'u8cp'),
    again(whyRoll, 'u8cp'),
    again(tiltSign, 'u8cp'),
    again(limits, 'u8cp'),
  ],
}
