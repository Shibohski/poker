import type { ItemSource, MultipleChoice } from '../schema'

const mc = (id: string, concepts: string[], prompt: string, options: string[], answer: number, explanation: string): MultipleChoice => ({
  kind: 'multipleChoice',
  id,
  concepts,
  prompt,
  options: options.map((text) => ({ text })),
  answer,
  explanation,
})

/** Unit 4: Pot Odds & Outs. Drills show the opponent's hand so outs and equity are exact. */
export const unit4: Record<string, ItemSource[]> = {
  u4l1: [
    {
      kind: 'tip',
      id: 'u4l1-tip-outs',
      title: 'What is an out?',
      body: "An out is an unseen card that turns your losing hand into the best one. In these drills your opponent's cards are face up, so you can count exactly.",
    },
    mc('u4l1-flush', ['odds.outs'], 'You hold two hearts and the flop has two more. How many outs to a flush?', ['9', '13', '11', '4'], 0, '13 hearts in the deck, minus the 4 you can see = 9.'),
    mc('u4l1-oesd', ['odds.outs'], 'You hold 8♠ 9♦ on a 7♣ 6♥ K♠ flop. How many outs to a straight?', ['8', '4', '9', '6'], 0, 'Any 5 or any 10 makes a straight: 4 + 4 = 8 outs. That is an open-ended straight draw.'),
    mc('u4l1-gutshot', ['odds.outs'], 'You hold 9♠ T♦ on a Q♣ 8♥ 2♠ flop. How many outs to a straight?', ['4', '8', '2', '6'], 0, 'Only a jack fills the gap (8-9-T-J-Q): 4 outs. That is a gutshot.'),
    {
      kind: 'tip',
      id: 'u4l1-tip-dirty',
      title: 'Dirty outs',
      body: "Some cards that improve you improve your opponent more, like a flush card that pairs the board when they hold a set. Those are not real outs. The engine only counts cards that actually put you ahead.",
    },
    { kind: 'gen', gen: 'countOuts', count: 4 },
    mc('u4l1-combo', ['odds.outs'], 'A flush draw plus an open-ended straight draw. Roughly how many outs?', ['15', '17', '12', '9'], 0, '9 flush outs + 8 straight outs, minus the 2 cards counted twice = 15.'),
  ],
  u4l2: [
    {
      kind: 'tip',
      id: 'u4l2-tip-24',
      title: 'The rule of 2 and 4',
      body: 'Quick estimate of your chance to hit: on the flop with two cards to come, outs × 4. On the turn with one card to come, outs × 2. A flush draw (9 outs) is about 36% on the flop and 18% on the turn.',
    },
    { kind: 'gen', gen: 'ruleOf24', count: 4 },
    {
      kind: 'sort',
      id: 'u4l2-sort-draws',
      concepts: ['odds.outs'],
      prompt: 'Sort these draws from fewest to most outs',
      items: ['Gutshot straight draw (4)', 'Two overcards (6)', 'Open-ended straight draw (8)', 'Flush draw (9)', 'Flush + straight draw (15)'],
      topLabel: 'Fewest outs',
      bottomLabel: 'Most outs',
      explanation: 'Gutshot 4 < overcards 6 < open-ender 8 < flush draw 9 < combo draw 15.',
    },
    mc('u4l2-flop-flush', ['odds.rule24'], 'Flush draw on the flop, all-in so you see both cards. About how often do you hit?', ['About 35%', 'About 18%', 'About 50%', 'About 9%'], 0, '9 × 4 = 36%. The exact answer is 35%.'),
    { kind: 'gen', gen: 'ruleOf24', count: 2 },
  ],
  u4l3: [
    {
      kind: 'tip',
      id: 'u4l3-tip-price',
      title: 'Pot odds',
      body: 'Your price is what you must call divided by the pot after you call. Pot 10, bet 5: you call 5 to win 20, so you need 5 ÷ 20 = 25% equity.',
    },
    { kind: 'gen', gen: 'potOdds', count: 3 },
    mc('u4l3-pot-bet', ['odds.potOdds'], 'Facing a pot-sized bet, how much equity do you need to call?', ['33%', '50%', '25%', '20%'], 0, 'Pot 10, bet 10: call 10 to win 30 = 33%.'),
    {
      kind: 'sort',
      id: 'u4l3-sort-sizes',
      concepts: ['odds.potOdds'],
      prompt: 'Sort these bets from cheapest to most expensive to call',
      items: ['⅓ pot (20%)', '½ pot (25%)', '¾ pot (30%)', 'Pot (33%)', '2× pot (40%)'],
      topLabel: 'Needs least equity',
      bottomLabel: 'Needs most equity',
      explanation: 'Bigger bets ask for more equity, but never more than 50% however big they get.',
    },
    { kind: 'gen', gen: 'potOdds', count: 3 },
  ],
  u4l4: [
    {
      kind: 'tip',
      id: 'u4l4-tip-compare',
      title: 'Equity vs price',
      body: 'Call when your equity is bigger than the price; fold when it is smaller. On the turn, outs × 2 gives your equity. Compare it with call ÷ final pot.',
    },
    { ...mc('u4l4-simple', ['odds.callFold'], 'You have about 18% equity and the bet asks for 25%. What do you do?', ['Fold', 'Call'], 0, '18% < 25%: calling loses money in the long run (ignoring future bets).'), fixedOrder: true },
    { kind: 'gen', gen: 'callOrFold', count: 6 },
    mc('u4l4-implied', ['odds.callFold'], 'Why might you call a little light with a well-hidden straight draw?', ['If you hit, you may win more later (implied odds)', 'Draws always win', 'The pot is always bigger than it looks', 'You should never call with draws'], 0, 'Implied odds: extra chips you expect to win after hitting. Use them sparingly; the rule is still equity vs price.'),
  ],
  u4cp: [
    { kind: 'gen', gen: 'countOuts', count: 2 },
    { kind: 'gen', gen: 'ruleOf24', count: 2 },
    { kind: 'gen', gen: 'potOdds', count: 2 },
    { kind: 'gen', gen: 'callOrFold', count: 4 },
  ],
}
