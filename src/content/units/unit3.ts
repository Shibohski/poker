import { CHART_NOTE, openPercent } from '../ranges/6max-100bb'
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

const TROUBLE = 'KJo, QJo, KTo, QTo, JTo, ATo, AJo, A9o'

/** Unit 3: Starting Hands (6-max, 100bb, baseline charts). */
export const unit3: Record<string, ItemSource[]> = {
  u3l1: [
    {
      kind: 'tip',
      id: 'u3l1-tip-169',
      title: '169 starting hands',
      body: 'There are 1,326 two-card combos but only 169 hand types: 13 pairs, 78 suited and 78 offsuit hands. Write the higher rank first, then "s" for suited or "o" for offsuit: AKs, T9o, 77.',
    },
    { kind: 'gen', gen: 'handNotation', count: 3 },
    mc('u3l1-169', ['hands.notation'], 'How many different starting-hand types (like AKs, AKo or 77) are there?', ['169', '52', '1,326', '13'], 0, '13 pairs + 78 suited + 78 offsuit = 169.'),
    {
      kind: 'tip',
      id: 'u3l1-tip-combos',
      title: 'Counting combos',
      body: 'Pairs come in 6 combos, suited hands in 4 and offsuit hands in 12. So you are dealt AK offsuit three times as often as AK suited.',
    },
    { kind: 'gen', gen: 'comboQuiz', count: 3 },
    mc('u3l1-ako', ['hands.combos'], 'Which do you get dealt more often: AKo or AKs?', ['AKo: 12 combos vs 4', 'AKs: 4 combos vs 12', 'Equally often'], 0, 'Offsuit hands have 12 combos (4 × 3 suit pairings); suited ones only 4.'),
    { kind: 'gen', gen: 'handFamily', count: 3 },
  ],
  u3l2: [
    {
      kind: 'tip',
      id: 'u3l2-tip-tight-early',
      title: 'Tight early, loose late',
      body: `Under the Gun, five players still act behind you, so someone often wakes up with a big hand: open only about ${openPercent('UTG')}% of hands. On the button only the blinds remain, so open about ${openPercent('BTN')}%.`,
    },
    {
      kind: 'tip',
      id: 'u3l2-tip-raise-or-fold',
      title: 'Raise or fold',
      body: `When it's folded to you, either raise (about 2.5bb) or fold. Open-limping lets the blinds in cheaply and gives up the initiative. ${CHART_NOTE}`,
    },
    { kind: 'gen', gen: 'openOrFold', count: 3, params: { positions: ['UTG', 'HJ'] } },
    { kind: 'gen', gen: 'sortOpenWidth' },
    { kind: 'gen', gen: 'openOrFold', count: 3, params: { positions: ['CO', 'BTN'] } },
    { kind: 'gen', gen: 'rangeCells', count: 2 },
    { kind: 'gen', gen: 'openPercentQuiz' },
    { kind: 'gen', gen: 'openOrFold', params: { positions: ['SB'] } },
  ],
  u3l3: [
    {
      kind: 'tip',
      id: 'u3l3-tip-options',
      title: 'Fold, call or 3-bet',
      body: 'When someone opens, you can fold, call or 3-bet. Ask two questions: how strong is their range (earlier seat = stronger), and will you have position after the flop?',
    },
    {
      kind: 'tip',
      id: 'u3l3-tip-vs-utg',
      title: 'Versus an early open',
      body: 'UTG opens a strong range. From the Cutoff, 3-bet only premiums (QQ+, AK) plus A5s as a bluff, call good pairs and strong suited hands, and fold the rest.',
    },
    { kind: 'gen', gen: 'facingOpen', count: 3, params: { spots: ['CO-vs-UTG'] } },
    {
      kind: 'tip',
      id: 'u3l3-tip-btn',
      title: 'On the button',
      body: "Against a Cutoff open you'll have position for the whole hand, so you can call wider and 3-bet your best hands plus a few suited aces.",
    },
    { kind: 'gen', gen: 'facingOpen', count: 3, params: { spots: ['BTN-vs-CO'] } },
    {
      kind: 'tip',
      id: 'u3l3-tip-bb',
      title: 'Big blind defense',
      body: "You've already paid 1bb and you close the action. Against a 2.5bb button open you call 1.5bb more to play for a 5.5bb pot, so defend wide.",
    },
    mc('u3l3-bb-price', ['ranges.facing', 'betting.sizing'], 'The Button opens to 2.5bb and the Small Blind folds. How much more must the Big Blind put in to call?', ['1.5bb', '2.5bb', '1bb', '3.5bb'], 0, 'You already have 1bb in, so calling 2.5bb costs 1.5bb more.'),
    { kind: 'gen', gen: 'facingOpen', count: 3, params: { spots: ['BB-vs-BTN'] } },
  ],
  u3l4: [
    {
      kind: 'tip',
      id: 'u3l4-tip-domination',
      title: 'Domination',
      body: 'When two hands share a card, the better kicker usually wins. AQ against AK wins only about a quarter of the time: AQ is "dominated".',
    },
    { kind: 'gen', gen: 'dominationQuiz', count: 3 },
    {
      kind: 'tip',
      id: 'u3l4-tip-trouble',
      title: 'Trouble hands',
      body: 'KJo, QJo, ATo and friends look pretty, but when they meet a raise from an early seat they are often dominated by AK, AQ, KQ. Against a UTG open, fold them.',
    },
    { kind: 'gen', gen: 'facingOpen', count: 3, params: { spots: ['CO-vs-UTG'], hands: TROUBLE } },
    mc('u3l4-a9o', ['hands.domination'], 'UTG opens and you hold A9o in the Cutoff. Why is folding right?', ["When UTG has an ace it's usually a better one", 'A9o is never a good hand', 'You should always 3-bet aces', 'You are out of position'], 0, "UTG's aces are AJ+ and big suited aces. When you pair your ace you're usually outkicked."),
    {
      kind: 'tip',
      id: 'u3l4-tip-suited',
      title: "Suited isn't magic",
      body: 'Two suited hole cards make a flush by the river only about 6% of the time. Suitedness adds roughly 2–3% equity: helpful, but it does not turn a weak hand into a good one.',
    },
    mc('u3l4-flush-odds', ['hands.families'], 'How often do two suited hole cards end up making a flush by the river?', ['About 6%', 'About 20%', 'About 35%', 'About half the time'], 0, 'About 6.4% using both of your suited cards.'),
    mc('u3l4-any-suited', ['hands.families', 'hands.domination'], 'Is "any two suited cards" worth playing?', ['No: suitedness adds only a few % of equity', 'Yes: flushes win big pots', 'Only from early position', 'Only in the big blind'], 0, 'Suited junk like 92s is still junk. Suitedness helps hands that are already close to playable.'),
  ],
  u3cp: [
    { kind: 'gen', gen: 'handNotation' },
    { kind: 'gen', gen: 'comboQuiz' },
    { kind: 'gen', gen: 'openOrFold', count: 3 },
    { kind: 'gen', gen: 'rangeCells' },
    { kind: 'gen', gen: 'sortOpenWidth' },
    { kind: 'gen', gen: 'facingOpen', count: 3 },
    { kind: 'gen', gen: 'dominationQuiz' },
  ],
}
