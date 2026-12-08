import type { ItemSource } from '../schema'
import { again, mc, tip } from './helpers'

/** Unit 7: Reading Opponents. The four player types match the bots in Practice → Play a match. */

const T = ['reads.types']
const A = ['reads.adjust']
const Z = ['reads.sizing']

const vpipWhat = mc(
  'u7-vpip',
  T,
  'What does VPIP measure?',
  ['How often a player voluntarily puts chips in before the flop', 'How often they win at showdown', 'How often they raise the river', 'How many chips they have'],
  'Voluntarily Put chips In Pot. Posting a blind does not count; calling or raising does.',
)
const rockRaise = mc(
  'u7-rock-raise',
  A,
  'A rock who has barely played a hand all session suddenly raises the river. You have one pair.',
  ['Believe them and usually fold', 'Re-raise as a bluff', 'Call: rocks bluff a lot', 'Go all-in'],
  'Rocks rarely bluff, and a river raise is about the strongest thing they can do. One pair is almost never good.',
)
const stationBluff = mc(
  'u7-station-bluff',
  A,
  'Against a calling station, bluffing is…',
  ['Mostly a waste: they call', 'The best way to win', 'Only good on the river', 'Required to stay balanced'],
  "Bluffs need folds. Stations don't fold, so value bet them instead.",
)
const smallRiver = mc(
  'u7-small-river',
  Z,
  'An opponent tends to bet big with strong hands and small with weak ones. On the river they bet a third of the pot. Most likely?',
  ['A weak or medium hand', 'The nuts', 'A big bluff', 'They misclicked'],
  'Sizing that follows hand strength is one of the most common patterns among recreational players. Small usually means not that strong.',
)

export const unit7: Record<string, ItemSource[]> = {
  u7l1: [
    tip('u7l1-tip', 'Two numbers that tell a story', 'VPIP: how often a player puts chips in voluntarily before the flop. PFR: how often they raise. Low VPIP = tight, high = loose. PFR close to VPIP = aggressive, far below = passive.'),
    { kind: 'gen', gen: 'playerTypeQuiz', count: 3 },
    vpipWhat,
    mc(
      'u7l1-gap',
      T,
      'An opponent has VPIP 45% and PFR 6%. What does that big gap mean?',
      ['They call a lot and rarely raise: passive', 'They raise almost every hand', 'They are very tight', 'Nothing: the stats are random'],
      'Most of the hands they play, they just call. That is the calling-station profile.',
    ),
    { kind: 'gen', gen: 'playerTypeQuiz', count: 3 },
    mc(
      'u7l1-aggression',
      T,
      'Which comparison best separates aggressive players from passive ones?',
      ['PFR compared with VPIP', 'VPIP alone', 'Their stack size', 'How fast they act'],
      'Two players can both play 25% of hands. The one who raises most of them (PFR near 25%) is aggressive.',
    ),
    mc(
      'u7l1-sample',
      T,
      'After how many hands do stats like VPIP start to mean something?',
      ['At least a hundred or so: small samples mislead', 'Five hands', 'One orbit', 'They are exact from the first hand'],
      'A player can be dealt three great hands in a row. You need a decent sample before trusting a number.',
    ),
  ],
  u7l2: [
    tip('u7l2-tip', 'Exploit the tendency', "Value bet the callers, bluff the folders, call the bluffers, and respect the rocks when they finally bet."),
    { kind: 'gen', gen: 'adjustmentQuiz', count: 4 },
    rockRaise,
    mc(
      'u7l2-maniac',
      A,
      'Against a maniac, your medium-strength hands should…',
      ['Call down more often: they bluff a lot', 'Always fold to a bet', 'Raise every street', 'Be played exactly as against a rock'],
      'A maniac bets many weak hands, so a medium hand is often best. Let them keep betting.',
    ),
    stationBluff,
    mc(
      'u7l2-limper',
      A,
      'A loose player limps into many pots. With a strong hand behind them you should…',
      ['Raise bigger than usual: they call anyway', 'Limp behind to trap', 'Fold to avoid them', 'Min-raise'],
      'Loose callers pay too much with weaker hands, so make the price bigger when you are ahead.',
    ),
    mc(
      'u7l2-tag',
      A,
      'Against a strong tight-aggressive regular, the best approach is usually…',
      ['Play solid and avoid fancy plays', 'Bluff every street', 'Call everything to keep them honest', 'Play every hand to show who is boss'],
      'Good players make few big mistakes. Your edge comes from other, weaker players.',
    ),
    { kind: 'gen', gen: 'adjustmentQuiz', count: 1 },
  ],
  u7l3: [
    tip('u7l3-tip', 'Bet-sizing tells', "Many recreational players size bets by hand strength: big with strong hands, small with weak hands or draws. Trust patterns you've seen several times, not a single hand."),
    smallRiver,
    mc(
      'u7l3-passive-raise',
      Z,
      'A passive player who rarely raises suddenly check-raises the turn. Usually?',
      ['A very strong hand', 'A pure bluff', 'A medium pair', 'A random hand'],
      'Passive players save raises for big hands. When the rare raise shows up, believe it.',
    ),
    mc(
      'u7l3-blocker-bet',
      Z,
      'A recreational player leads for a tiny bet (about 15% of the pot) on the river. Often this is…',
      ['A medium hand hoping for a cheap showdown', 'The nuts trying to get paid', 'A huge bluff', 'A misread hand'],
      'Small "blocking" bets try to set their own price. Strong hands usually bet more.',
    ),
    mc(
      'u7l3-overbet',
      Z,
      'After calling the flop and turn, a typical low-stakes opponent bets more than the pot on the river. This is usually…',
      ['Very strong: big river bets are rarely bluffs at low stakes', 'A bluff', 'A medium hand', 'A sign they are tilted'],
      'Most low-stakes players bluff big rivers far less often than they should, so a huge bet leans heavily to value.',
    ),
    mc(
      'u7l3-pattern',
      Z,
      'Which read is the most reliable?',
      ["A betting pattern you've seen over many hands", 'One hand you saw yesterday', 'How they stack their chips', 'Their username'],
      'Repeated patterns beat single observations. One hand can be anything.',
    ),
    mc(
      'u7l3-instant',
      Z,
      'An opponent calls your flop bet instantly, every time. That often means…',
      ['A medium hand or a draw, not a monster', 'Always the nuts', 'Always a bluff', 'They are not paying attention'],
      'Instant calls usually mean no raise was considered: often a draw or a medium made hand.',
    ),
    mc(
      'u7l3-draw-size',
      Z,
      'A player always bets the pot with draws and half the pot with made hands. On a two-flush flop they bet the pot. Most likely?',
      ['A draw', 'A set', 'Top pair', 'Nothing at all'],
      'Their sizing has told you before. Use it, and keep checking it still holds.',
    ),
    mc(
      'u7l3-use',
      Z,
      'What is the best way to use reads?',
      ['Adjust step by step and keep checking them: reads can be wrong', 'Bet your whole stack on one read', 'Ignore reads completely', 'Only use them preflop'],
      'Good players hold reads loosely and update as they see more hands.',
    ),
    { kind: 'gen', gen: 'adjustmentQuiz', count: 2 },
  ],
  u7l4: [
    tip('u7l4-tip', 'Try it at the table', 'Practice → Play a match puts these types in front of you: Pebble is a rock, Gulp a calling station, Blaze a maniac and Kit a solid regular.'),
    { kind: 'gen', gen: 'playerTypeQuiz', count: 2 },
    mc(
      'u7l4-gulp',
      A,
      'Gulp (a calling station) has called your flop and turn bets. River: you have top pair with a good kicker, and Gulp checks.',
      ['Bet for value', 'Check behind', 'Fold', 'Bet tiny to block'],
      'Stations call with worse pairs. Get paid.',
    ),
    mc(
      'u7l4-pebble',
      A,
      'Pebble (a rock) re-raises before the flop for the first time in an hour. You hold A♣ J♦.',
      ['Fold', 'Re-raise all-in', 'Call and hope to hit', 'Raise again small'],
      "A rock's re-raise is mostly big pairs and AK. A♣ J♦ is dominated.",
    ),
    mc(
      'u7l4-blaze',
      A,
      'Blaze (a maniac) has bet every street. On the river you hold second pair.',
      ['Call: Blaze bluffs often', 'Fold: second pair is never good', 'Raise all-in', 'Check-raise'],
      'Against a maniac, medium hands win often. Calling lets them keep bluffing.',
    ),
    mc(
      'u7l4-missed',
      A,
      'Your draw missed on the river against Gulp, who checks to you.',
      ['Check: Gulp calls too much to bluff', 'Bet big', 'Bet small', 'Go all-in'],
      'Bluffs need folds, and Gulp does not fold. Give up cheaply.',
    ),
    { kind: 'gen', gen: 'adjustmentQuiz', count: 2 },
    mc(
      'u7l4-kit',
      A,
      'Kit (a solid regular) makes a small c-bet on A♠ 7♦ 2♣. How should you read it?',
      ['As a bet with a wide range: play your own hand normally', 'Kit must have an ace', 'Kit is bluffing', 'Kit has a set'],
      'Good players bet small often on dry ace-high flops, with all sorts of hands. Do not over-read it.',
    ),
  ],
  u7cp: [
    { kind: 'gen', gen: 'playerTypeQuiz', count: 3 },
    { kind: 'gen', gen: 'adjustmentQuiz', count: 2 },
    again(vpipWhat, 'u7cp'),
    again(rockRaise, 'u7cp'),
    again(stationBluff, 'u7cp'),
    again(smallRiver, 'u7cp'),
  ],
}
