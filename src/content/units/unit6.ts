import type { ItemSource } from '../schema'
import { again, mc, sortOf, tip } from './helpers'

/** Unit 6: Bluffing. Break-even maths and blockers are generated; judgement calls are hand-written. */

const B = ['bluff.breakeven']
const S = ['bluff.selection']
const SB = ['bluff.semi']
const K = ['bluff.blockers']

const halfPot = mc('u6-half-pot', B, 'A half-pot bluff must work how often to break even?', ['33%', '50%', '25%', '20%'], 'Bet 1 into 2: 1 ÷ (2 + 1) = 33%.')
const station = mc(
  'u6-station',
  S,
  'Who is the worst player to bluff?',
  ['A calling station who rarely folds', 'A tight player who folds a lot', 'A player who just folded three hands', 'Someone short on time'],
  'A bluff only wins when they fold. Against someone who never folds, just value bet.',
)
const semiWhat = mc(
  'u6-semi-what',
  SB,
  'What is a semi-bluff?',
  ['A bet with a hand that is behind now but can improve', 'A bluff for half the pot', 'A bet with a medium-strength made hand', 'Checking with a draw'],
  'It wins two ways: they fold now, or you hit your draw when called.',
)
const blockerWhy = mc(
  'u6-blocker-why',
  K,
  'Why do blockers make better bluffs?',
  ["They make your opponent's strongest hands less likely, so they fold more", 'They guarantee a fold', 'They improve your hand', 'They make the pot bigger'],
  "If you hold a card they'd need for the nuts, there are fewer nut hands that can call.",
)

export const unit6: Record<string, ItemSource[]> = {
  u6l1: [
    tip('u6l1-tip', 'Two ways to win', 'Have the best hand at showdown, or make everyone fold. A bluff only wins by folds, so it must work at least bet ÷ (pot + bet) of the time.'),
    { kind: 'gen', gen: 'breakevenQuiz', count: 3 },
    halfPot,
    mc('u6l1-pot', B, 'A pot-sized bluff must work how often to break even?', ['50%', '33%', '100%', '66%'], 'Bet 1 into 1: 1 ÷ (1 + 1) = 50%.'),
    sortOf(
      'u6l1-sort',
      B,
      'Sort these bluff sizes from fewest to most folds needed',
      ['⅓ pot', '½ pot', '¾ pot', 'Pot', '2× pot'],
      'Fewest folds needed',
      'Most folds needed',
      '25% → 33% → 43% → 50% → 67%. Bigger bluffs risk more, so they must work more often.',
    ),
    { kind: 'gen', gen: 'breakevenQuiz', count: 2 },
    mc(
      'u6l1-fold-equity',
      B,
      'What is "fold equity"?',
      ['The value you gain from the chance your opponent folds', 'Your share of the pot at showdown', 'The chips you save by folding', 'The rake'],
      'Every bet with a hand that might not be best carries fold equity: sometimes they simply give up.',
    ),
    station,
  ],
  u6l2: [
    tip('u6l2-tip', 'Tell a believable story', 'Bluff when your bets make sense for a strong hand you could have, against players who can fold, on cards that help your range.'),
    { kind: 'gen', gen: 'bluffOrGiveUp', count: 5 },
    mc(
      'u6l2-tight',
      S,
      'Which opponent is the best target for a bluff?',
      ['A tight player who folds a lot', 'A calling station', 'A maniac who raises everything', 'Two players at once'],
      'Bluffs need folds. Tight players give you the most.',
    ),
    mc(
      'u6l2-scare',
      S,
      'You raised preflop and the caller checks to you on the turn. The turn card is an ace. Why is it a good card to bluff?',
      ["Your range has more aces than the caller's", 'Aces always make the nuts', 'The caller must fold to any bet', 'It completes your flush'],
      'Big aces are in your raising range. The caller has fewer of them, since many would have 3-bet before the flop.',
    ),
    mc(
      'u6l2-multiway',
      S,
      'Bluffing into three opponents is usually…',
      ['Bad: one of them is likely to call', 'Great: more chips in the pot', 'Fine if you bet small', 'Required on the river'],
      'Every opponent must fold for a bluff to work. The more of them, the less likely.',
    ),
    mc(
      'u6l2-showdown',
      S,
      'On the river, the best hands to bluff with usually have…',
      ['No showdown value: they cannot win by checking', 'Top pair', 'A medium pair', 'The nuts'],
      "A medium hand can win by checking, so bluffing with it wastes its value. Bluff with hands that can't win otherwise.",
    ),
    mc(
      'u6l2-why',
      S,
      'Why bluff at all, if a bluff sometimes loses?',
      ['If you never bluff, opponents fold to your bets and only pay off your big hands', 'To make poker exciting', 'Bluffs win more than value bets', 'The rules require it'],
      'Balanced bettors get paid. A player who never bluffs is easy to read.',
    ),
  ],
  u6l3: [
    tip('u6l3-tip', 'Semi-bluffs', "Betting a draw wins two ways: they fold now, or you hit when called. A flush draw on the flop hits by the river about 35% of the time."),
    semiWhat,
    mc(
      'u6l3-best',
      SB,
      'The flop is K♠ 9♠ 4♦. Which hand is the best semi-bluff?',
      ['Q♠ J♠', '7♣ 6♣', '5♦ 3♦', '8♥ 2♥'],
      'Q♠ J♠ has a flush draw (9 outs) plus a gutshot to a straight with any ten: about 12 outs. The others have almost none.',
    ),
    { kind: 'gen', gen: 'ruleOf24', count: 3 },
    { kind: 'gen', gen: 'countOuts', count: 2 },
    mc(
      'u6l3-vs-call',
      SB,
      'Why bet a strong draw instead of just calling?',
      ['Betting can win the pot right away; calling can only win by hitting', 'Calling is against the rules', 'Betting makes your draw more likely to hit', 'You save chips by betting'],
      'Fold equity plus draw equity is often worth more than draw equity alone.',
    ),
    mc(
      'u6l3-when',
      SB,
      'A semi-bluff is strongest when…',
      ['You have many outs and your opponent can fold', 'You have no outs', 'Your opponent never folds', 'It is the river'],
      'Both ways to win need to be real: decent equity and a chance of folds.',
    ),
    mc(
      'u6l3-river',
      SB,
      'On the river, a missed draw…',
      ['Cannot improve: any bet is now a pure bluff', 'Is still a semi-bluff', 'Should always be bet', 'Wins at showdown half the time'],
      'No cards are left to come, so the only way to win is a fold.',
    ),
  ],
  u6l4: [
    tip('u6l4-tip', 'Blockers', 'A blocker is a card in your hand that makes certain hands impossible for your opponent. Hold the A♠ on a three-spade board and nobody else has the nut flush.'),
    { kind: 'gen', gen: 'nutBlocker', count: 3 },
    blockerWhy,
    mc(
      'u6l4-trips',
      K,
      'The board is K♠ K♦ 7♣ 4♥ 2♠. Which card in your hand makes it less likely your opponent has trips?',
      ['A king', 'A seven', 'An ace', 'A two'],
      'Only two kings are unseen. Holding one leaves a single king for your opponent.',
    ),
    mc(
      'u6l4-both',
      K,
      'The board is Q♥ J♥ T♦ 4♣ 2♥. Which single card blocks both the nut flush and the nut straight?',
      ['A♥', 'K♣', '9♥', '2♣'],
      'A♥ is the ace-high flush card, and the nut straight (A-K-Q-J-T) needs an ace.',
    ),
    { kind: 'gen', gen: 'nutBlocker', count: 2 },
    mc(
      'u6l4-tiebreak',
      K,
      'How much should blockers drive your bluffing?',
      ['They help choose between similar bluffs, not decide on their own', 'Always bluff with any blocker', 'Never think about them', 'Only on the flop'],
      'Opponent type, the story you tell and your bet size matter more. Blockers break ties.',
    ),
  ],
  u6cp: [
    { kind: 'gen', gen: 'breakevenQuiz', count: 2 },
    { kind: 'gen', gen: 'bluffOrGiveUp', count: 2 },
    { kind: 'gen', gen: 'nutBlocker', count: 2 },
    again(halfPot, 'u6cp'),
    again(station, 'u6cp'),
    again(semiWhat, 'u6cp'),
    again(blockerWhy, 'u6cp'),
  ],
}
