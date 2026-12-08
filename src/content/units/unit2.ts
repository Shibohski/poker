import type { ItemSource, MultipleChoice } from '../schema'

const mc = (id: string, concepts: string[], prompt: string, options: string[], answer: number, explanation: string, extra: Partial<MultipleChoice> = {}): MultipleChoice => ({
  kind: 'multipleChoice',
  id,
  concepts,
  prompt,
  options: options.map((text) => ({ text })),
  answer,
  explanation,
  ...extra,
})

/** Unit 2: Positions & Betting (6-max). */
export const unit2: Record<string, ItemSource[]> = {
  u2l1: [
    {
      kind: 'tip',
      id: 'u2l1-tip-seats',
      title: 'Six seats',
      body: 'Seats are named from the dealer button. Going clockwise: Button (BTN), Small Blind (SB), Big Blind (BB), Under the Gun (UTG), Hijack (HJ), Cutoff (CO). The button moves one seat left every hand, so everyone plays every seat.',
    },
    mc('u2l1-blinds', ['positions.names'], 'Which two seats post forced bets before the cards are dealt?', ['Small Blind and Big Blind', 'Button and Small Blind', 'Under the Gun and Big Blind', 'Button and Big Blind'], 0, 'The small blind posts 0.5bb and the big blind 1bb. These forced bets give everyone something to fight for.'),
    { kind: 'gen', gen: 'nameSeat', count: 3 },
    { kind: 'gen', gen: 'seatName', count: 2 },
    {
      kind: 'tip',
      id: 'u2l1-tip-groups',
      title: 'Early and late',
      body: 'UTG and HJ are early seats: many players still act after you. CO and BTN are late seats: only a few players remain behind you. The blinds act last before the flop but first after it.',
    },
    mc('u2l1-cutoff', ['positions.names'], 'Where is the Cutoff?', ['Just right of the button', 'Just left of the button', 'Left of the big blind', 'In the big blind'], 0, 'The Cutoff sits right before the button in the acting order. Its name comes from "cutting off" the button by raising first.'),
    { kind: 'gen', gen: 'nameSeat', count: 2 },
    mc('u2l1-button-moves', ['positions.names'], 'The dealer button moves after every hand. Which way?', ['One seat clockwise (to the left)', 'One seat counter-clockwise', 'To the winner of the pot', 'It stays with the dealer'], 0, 'The button moves one seat to the left (clockwise), so the blinds and every other position rotate around the table.'),
    { kind: 'gen', gen: 'seatName', count: 1 },
  ],
  u2l2: [
    {
      kind: 'tip',
      id: 'u2l2-tip-preflop',
      title: 'Preflop order',
      body: 'Before the flop, Under the Gun acts first and action moves clockwise: UTG, HJ, CO, BTN, SB, BB. The big blind acts last because its blind already counts as a bet.',
    },
    { kind: 'gen', gen: 'whoActs', count: 2, params: { street: 'preflop' } },
    { kind: 'gen', gen: 'actingOrder', params: { street: 'preflop' } },
    {
      kind: 'tip',
      id: 'u2l2-tip-postflop',
      title: 'After the flop',
      body: 'On the flop, turn and river, the first player still in the hand to the left of the button acts first: SB, BB, UTG, HJ, CO, BTN. If the button is still in, it acts last on every street.',
    },
    { kind: 'gen', gen: 'whoActs', count: 3, params: { street: 'postflop' } },
    mc('u2l2-sb-btn', ['positions.order'], 'The Small Blind and the Button see a flop. Who acts first?', ['Small Blind', 'Button'], 0, 'After the flop, the small blind acts first among the remaining players; the button always acts last.', { table: { active: ['SB', 'BTN'] } }),
    { kind: 'gen', gen: 'actingOrder', count: 2, params: { street: 'postflop' } },
    mc('u2l2-bb-last', ['positions.order'], 'Why does the big blind act last before the flop?', ['Its blind is already a full bet, so it acts after everyone else responds', 'It has the best cards', 'It sits next to the dealer', "It doesn't: UTG acts last"], 0, 'Action starts left of the big blind. The big blind has already "bet" 1bb, so it gets the last word preflop.'),
  ],
  u2l3: [
    {
      kind: 'tip',
      id: 'u2l3-tip-power',
      title: 'Position is power',
      body: 'Acting last means you see what your opponent does before you decide. That lets you value-bet thinner, bluff cheaper, and keep the pot small with medium hands. Being "in position" is worth real money over thousands of hands.',
    },
    { kind: 'gen', gen: 'whoHasPosition', count: 3 },
    mc('u2l3-button-best', ['positions.value'], 'Why is the button the most profitable seat?', ['It acts last on every street after the flop', "It's dealt its cards first", 'The dealer collects a bonus', 'It acts first after the flop'], 0, 'The button always has position after the flop, so it plays every pot with more information than its opponents.'),
    mc('u2l3-oop-tighter', ['positions.value'], "You'll be out of position for the whole hand. How should that change your preflop choices?", ['Play tighter: fewer, stronger hands', 'Play looser to make up for it', 'Limp more often', 'No change'], 0, 'Out of position you realise less of your equity, so you need stronger hands to show a profit. This is why early-seat ranges are tight.'),
    { kind: 'gen', gen: 'whoHasPosition', count: 2 },
    mc('u2l3-sb-oop', ['positions.value', 'positions.order'], 'Which seat is out of position against everyone after the flop?', ['Small Blind', 'Big Blind', 'Button', 'Cutoff'], 0, 'The small blind acts first on every postflop street, which is why it is the toughest seat to play.'),
    { kind: 'gen', gen: 'actingOrder', params: { street: 'postflop' } },
  ],
  u2l4: [
    {
      kind: 'tip',
      id: 'u2l4-tip-preflop',
      title: 'Preflop actions',
      body: 'Open: the first raise (usually 2–3bb). Limp: just calling the big blind. 3-bet: re-raising an open, about 3× the open in position and 4× out of position. 4-bet: re-raising a 3-bet.',
    },
    mc('u2l4-open', ['betting.vocab'], 'Everyone folds to you and you raise to 2.5bb. What is that called?', ['An open (raise first in)', 'A 3-bet', 'A limp', 'A c-bet'], 0, 'The first voluntary raise is an "open" or "raise first in".'),
    mc('u2l4-3bet', ['betting.vocab'], 'The Cutoff opens and you re-raise from the Button. That is a…', ['3-bet', '4-bet', 'Open', 'Check-raise'], 0, 'Re-raising an open is a 3-bet.'),
    mc('u2l4-why-3', ['betting.vocab'], 'Why is a re-raise of an open called a "3-bet"?', ['The big blind is bet 1, the open bet 2, the re-raise bet 3', "It's 3× the big blind", 'It happens on the third street', 'Three players are in the pot'], 0, 'Counting bets: the big blind is the first, the open the second, the re-raise the third.'),
    { kind: 'sort', id: 'u2l4-sort-actions', concepts: ['betting.vocab', 'betting.sizing'], prompt: 'Sort these preflop actions from smallest to biggest', items: ['Limp (call 1bb)', 'Open to 2.5bb', '3-bet to 8bb', '4-bet to 20bb'], topLabel: 'Smallest', bottomLabel: 'Biggest', explanation: 'Each raise is roughly 2.5–3× the last: limp, open, 3-bet, 4-bet.' },
    {
      kind: 'tip',
      id: 'u2l4-tip-postflop',
      title: 'After the flop',
      body: 'C-bet (continuation bet): the preflop raiser bets again on the flop. Check-raise: check, then raise when your opponent bets. Bets are sized as a share of the pot, most often 1/3 to 3/4 pot.',
    },
    mc('u2l4-cbet', ['betting.vocab'], 'You raised preflop and got one caller. On the flop you bet. That is a…', ['Continuation bet (c-bet)', 'Donk bet', '3-bet', 'Check-raise'], 0, 'The preflop aggressor continuing with a flop bet is a c-bet.'),
    mc('u2l4-check-raise', ['betting.vocab'], 'You check, your opponent bets, and you raise. That is a…', ['Check-raise', 'C-bet', '3-bet', 'Limp-raise'], 0, 'Checking then raising the bet behind you is a check-raise.'),
    mc('u2l4-half-pot', ['betting.sizing'], 'The pot is 6bb. How much is a half-pot bet?', ['3bb', '6bb', '2bb', '12bb'], 0, 'Half of 6bb is 3bb.'),
    { kind: 'gen', gen: 'potSize', count: 3 },
    mc('u2l4-limp', ['betting.vocab'], 'What is a "limp"?', ['Calling the big blind instead of raising', 'Folding out of turn', 'A tiny raise', 'Checking the river'], 0, 'Limping means entering the pot by just calling the big blind. Our baseline strategy never open-limps.'),
  ],
  u2cp: [
    { kind: 'gen', gen: 'nameSeat', count: 2 },
    { kind: 'gen', gen: 'seatName' },
    { kind: 'gen', gen: 'whoActs', count: 2 },
    { kind: 'gen', gen: 'actingOrder' },
    { kind: 'gen', gen: 'whoHasPosition', count: 2 },
    mc('u2cp-3bet', ['betting.vocab'], 'UTG opens, the Hijack re-raises, and UTG raises again. UTG\'s second raise is a…', ['4-bet', '3-bet', 'C-bet', 'Open'], 0, 'Open (bet 2), 3-bet (bet 3), 4-bet (bet 4).'),
    { kind: 'gen', gen: 'potSize', count: 2 },
    mc('u2cp-position', ['positions.value'], 'Which is the biggest advantage of being in position?', ['You see your opponent act before you decide', 'You get better cards', 'You pay smaller blinds', 'You always win ties'], 0, 'Information: acting last lets you react to what your opponent did.'),
  ],
}
