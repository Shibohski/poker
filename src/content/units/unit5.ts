import type { ItemSource } from '../schema'
import { again, mc, sortOf, tip } from './helpers'

/** Unit 5: Postflop Basics. Texture and hand names are generated from real cards; strategy is hand-written. */

const T = ['postflop.texture']
const M = ['postflop.madeHand']
const C = ['postflop.cbet']
const V = ['postflop.value']

const raiserFlop = mc(
  'u5-raiser-flop',
  T,
  'You raised preflop and the big blind called. Which flop usually suits your range better than theirs?',
  ['A♠ K♦ 4♣', '7♥ 6♥ 5♣', '6♦ 5♣ 4♥', '9♠ 8♠ 7♦'],
  "The raiser has more big aces and kings (AA, KK, AK). The big blind defends with many small connected hands, which hit low, connected flops.",
)
const overpairDanger = mc(
  'u5-overpair-danger',
  T,
  'You hold Q♠ Q♣. Which flop is the most dangerous for your queens?',
  ['8♥ 7♥ 6♣', '9♦ 4♣ 2♠', '5♠ 5♦ 2♣', '7♦ 3♣ 2♥'],
  'Connected and two-tone: straights are already possible and many turns complete a draw. The others are dry.',
)
const cbetDefinition = mc(
  'u5-cbet-what',
  C,
  'You raised preflop, the big blind called and checks the flop. You bet. What is that bet called?',
  ['A continuation bet (c-bet)', 'A donk bet', 'A check-raise', 'A 3-bet'],
  'The preflop raiser "continues" the story with another bet. A donk bet is a bet into the preflop raiser.',
)
const cbetBoard = mc(
  'u5-cbet-board',
  C,
  'As the preflop raiser, which flop is the best spot for a small c-bet?',
  ['A♦ 8♣ 3♠', '8♥ 7♥ 6♦', '9♠ 8♠ 5♠', 'T♥ 9♥ 8♣'],
  'Dry and ace-high: it favours your range, few draws need charging, so a small bet takes the pot often.',
)
const valueDefinition = mc(
  'u5-value-what',
  V,
  'What makes a bet a "value bet"?',
  ['It gets called by worse hands more often than by better ones', 'It is bigger than half the pot', 'You hold the nuts', 'Nobody can call it'],
  "You bet because worse hands pay you. If only better hands call, it's not value.",
)
const bluffNotValue = mc(
  'u5-bluff-vs-value',
  V,
  'Which river bet is a bluff, not a value bet?',
  ['7♦ 6♦ after your flush draw missed', 'A set on a dry board', 'The nut flush', 'Top pair, top kicker against a calling station'],
  'A missed draw only wins if they fold. The others get called by worse hands.',
)

export const unit5: Record<string, ItemSource[]> = {
  u5l1: [
    tip('u5l1-tip', 'Read the board', 'Before you bet, read the flop. Dry boards like K♠ 7♦ 2♣ give few draws. Wet boards like 9♥ 8♥ 6♣ give many. Paired and one-suit boards each play differently.'),
    { kind: 'gen', gen: 'boardTexture', count: 4 },
    overpairDanger,
    raiserFlop,
    { kind: 'gen', gen: 'boardTexture', count: 2 },
    mc(
      'u5l1-why-big',
      T,
      "You're ahead on a wet board. Why bet bigger than on a dry one?",
      ['To make draws pay more to see the next card', 'Because draws never fold', 'To keep the pot small', 'Bigger bets are always better'],
      'Draws have real equity. A bigger bet gives them the wrong price, so they either pay too much or fold.',
    ),
    sortOf(
      'u5l1-sort',
      T,
      'Sort these flops from driest to wettest',
      ['A♠ 7♦ 2♣', 'A♠ 7♠ 2♣', 'J♥ T♥ 4♣', '9♥ 8♥ 7♥'],
      'Driest',
      'Wettest',
      'Rainbow and unconnected → one flush draw → flush and straight draws → one suit and connected, where flushes and straights are already possible.',
    ),
  ],
  u5l2: [
    tip('u5l2-tip', 'Name your hand', 'From strongest: a set (pocket pair + board card), two pair, an overpair, top pair, then weaker pairs. Draws are not made hands yet: they need another card.'),
    { kind: 'gen', gen: 'madeHandQuiz', count: 5 },
    sortOf(
      'u5l2-sort',
      M,
      'The flop is K♦ 8♣ 3♠. Sort these hands from strongest to weakest',
      ['8♠ 8♥', 'K♠ 8♦', 'A♠ A♣', 'K♥ Q♠', '9♣ 9♦'],
      'Strongest',
      'Weakest',
      'Set of eights > two pair (kings and eights) > overpair (aces) > top pair (kings) > a pair below the top card (nines).',
    ),
    mc(
      'u5l2-tptk',
      M,
      'What does "top pair, top kicker" mean?',
      ['You pair the highest board card and hold the best possible side card', 'You hold the two highest cards in the deck', 'Your pair is higher than every board card', 'You have two pair'],
      'For example A♠ K♣ on K♦ 8♣ 3♠: top pair (kings) with the best kicker (an ace).',
    ),
    { kind: 'gen', gen: 'madeHandQuiz', count: 2 },
    mc(
      'u5l2-set-hidden',
      M,
      'Why is a set (a pocket pair that hits the board) so profitable?',
      ['It is strong and well hidden, so opponents pay it off', 'It can never lose', 'It is the nuts on every board', 'It always makes a full house'],
      'Opponents see one board card and rarely put you on three of a kind, so top pairs and overpairs pay you off.',
    ),
  ],
  u5l3: [
    tip('u5l3-tip', 'The continuation bet', "When you raise preflop and bet again on the flop, that's a c-bet. It works because your range is stronger, and an unpaired hand misses the flop about two times in three."),
    cbetDefinition,
    cbetBoard,
    mc(
      'u5l3-multiway',
      C,
      'Why c-bet less often against two or more opponents?',
      ['Someone is more likely to have hit the flop', 'C-bets are against the rules multiway', 'The pot is smaller multiway', 'You are always behind multiway'],
      'Each extra player is another chance that someone connected. Bluffs work less; value bets still work.',
    ),
    mc(
      'u5l3-size-dry',
      C,
      'A common c-bet size on a dry flop like K♣ 7♦ 2♥?',
      ['Small, about a third of the pot', 'All-in', 'Twice the pot', 'Always the exact minimum'],
      'Few hands connect with a dry flop, so a small bet does the job cheaply.',
    ),
    mc(
      'u5l3-wet',
      C,
      'On a wet flop like J♥ T♥ 8♣, your c-bets should usually be…',
      ['Less frequent, and bigger when you bet', 'More frequent and tiny', 'Exactly the same as on dry boards', 'Never made'],
      'Wet boards hit the caller more often. Bet your strong hands and good draws bigger, and check more of the rest.',
    ),
    { kind: 'gen', gen: 'boardTexture', count: 2 },
    mc(
      'u5l3-turn',
      C,
      'Your flop c-bet with nothing gets called. The turn is a blank and you still have nothing. A sound default?',
      ['Often check and give up, unless you picked up a draw', 'Always bet again, bigger', 'Go all-in', 'Fold before they act'],
      'A call shows some strength. Keep firing when you have equity or a scare card helps your story, not by default.',
    ),
    mc(
      'u5l3-position',
      C,
      'Who can c-bet more often: the raiser in position or out of position?',
      ['In position: you act last on every later street', 'Out of position', 'There is no difference', 'Whoever has more chips'],
      'Acting last means you see what they do first, so you can bet, check back or give up with more information.',
    ),
    mc(
      'u5l3-bluff-candidate',
      C,
      "The flop is Q♠ 7♦ 2♣ and you're the raiser. Which hand is the best c-bet bluff?",
      ['A♥ K♥', '8♠ 8♣', 'Q♥ Q♦', '7♣ 7♥'],
      'A♥ K♥ has no pair but six outs to top pair. 8♠ 8♣ would rather check, and the two sets are value bets, not bluffs.',
    ),
  ],
  u5l4: [
    tip('u5l4-tip', 'Why bet?', "Value: worse hands call. Protection: make draws pay, or fold, instead of giving them a free card. Betting a medium hand to make better hands fold rarely works."),
    valueDefinition,
    mc(
      'u5l4-tptk',
      V,
      'You have top pair, good kicker on a dry board. The main reason to bet?',
      ['Value: worse pairs and draws will call', 'To make better hands fold', 'To bluff', 'To keep the pot small'],
      "Plenty of worse hands call: weaker pairs, worse kickers, draws. That's value.",
    ),
    mc(
      'u5l4-protect',
      V,
      'You hold an overpair on 9♥ 8♥ 4♣. Why bet the flop?',
      ['Value and protection: charge the many draws', 'To make better hands fold', 'Overpairs must always check', 'To slowplay'],
      'Flush and straight draws have lots of equity. Betting makes them pay, and checking gives them a free card.',
    ),
    mc(
      'u5l4-medium-river',
      V,
      'River: you have middle pair and your opponent checks to you. Usually best?',
      ['Check: worse hands fold to a bet and better hands call', 'Bet big for value', 'Go all-in', 'Bet small to protect'],
      'With a medium hand, a bet mostly folds out worse and gets called by better. Take the free showdown.',
    ),
    mc(
      'u5l4-station',
      V,
      'River against a calling station, you have top pair with a weak kicker. Best play?',
      ['Bet: they call with worse pairs', 'Check: they might be bluffing', 'Bet huge as a bluff', 'Fold'],
      "Against someone who calls too much, bet thinner for value. They'll pay with worse.",
    ),
    mc(
      'u5l4-free-card',
      V,
      'What does "giving a free card" mean?',
      ['Checking lets a draw see the next card at no cost', 'The dealer exposes a card', 'Folding your hand face up', 'Betting the minimum'],
      'When you have a vulnerable hand, a free card can let a draw get there for nothing.',
    ),
    bluffNotValue,
    mc(
      'u5l4-slowplay',
      V,
      'Slowplaying (checking a monster to trap) works best…',
      ['On dry boards where few cards can beat you', 'On wet boards with many draws', 'Against several opponents', 'Whenever you have top pair'],
      'On a dry board a free card rarely hurts. On a wet board it gives draws a free shot at beating you.',
    ),
    { kind: 'gen', gen: 'madeHandQuiz', count: 2 },
  ],
  u5cp: [
    { kind: 'gen', gen: 'boardTexture', count: 3 },
    { kind: 'gen', gen: 'madeHandQuiz', count: 3 },
    again(raiserFlop, 'u5cp'),
    again(cbetBoard, 'u5cp'),
    again(cbetDefinition, 'u5cp'),
    again(valueDefinition, 'u5cp'),
    again(bluffNotValue, 'u5cp'),
    again(overpairDanger, 'u5cp'),
  ],
}
