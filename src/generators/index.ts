import type { Exercise } from '../content/schema'
import type { Rng } from '../engine/rng'
import type { OpenPosition } from '../content/ranges/6max-100bb'
import { callOrFold, countOuts, potOdds, ruleOf24 } from './odds'
import { boardTexture, madeHandQuiz } from './postflop'
import { bluffOrGiveUp, breakevenQuiz, nutBlocker } from './bluffing'
import { adjustmentQuiz, playerTypeQuiz } from './reads'
import { buyInCount, stakeForRoll } from './bankroll'
import { actingOrder, nameSeat, potSize, seatName, whoActs, whoHasPosition } from './positions'
import { buildHand, findTheNuts, handVsHand, type HandVsHandMode, nameTheHand, type NameTheHandParams, pickBestHand, sortCategories, whichBeats } from './rankings'
import { comboQuiz, dominationQuiz, facingOpen, handFamily, handNotation, openOrFold, openPercentQuiz, rangeCells, sortOpenWidth } from './starting'

type Street = { street?: 'preflop' | 'postflop' }

export type Generator = (rng: Rng, params: Record<string, unknown>) => Exercise

/** Generators addressable from lesson content by name. */
export const GENERATORS: Record<string, Generator> = {
  nameTheHand: (rng, p) => nameTheHand(rng, p as NameTheHandParams),
  whichBeats: (rng) => whichBeats(rng),
  pickBestHand: (rng, p) => pickBestHand(rng, p as { hands?: number }),
  handVsHand: (rng, p) => handVsHand(rng, p as { mode?: HandVsHandMode }),
  buildHand: (rng) => buildHand(rng),
  findTheNuts: (rng, p) => findTheNuts(rng, p as { boardSize?: 3 | 4 | 5 }),
  sortCategories: (rng, p) => sortCategories(rng, p as { count?: number }),
  // Unit 2: positions & betting
  nameSeat: (rng) => nameSeat(rng),
  seatName: (rng) => seatName(rng),
  whoActs: (rng, p) => whoActs(rng, p as Street),
  actingOrder: (rng, p) => actingOrder(rng, p as Street),
  whoHasPosition: (rng) => whoHasPosition(rng),
  potSize: (rng) => potSize(rng),
  // Unit 3: starting hands
  handNotation: (rng) => handNotation(rng),
  comboQuiz: (rng) => comboQuiz(rng),
  handFamily: (rng) => handFamily(rng),
  openOrFold: (rng, p) => openOrFold(rng, p as { positions?: OpenPosition[] }),
  facingOpen: (rng, p) => facingOpen(rng, p as { spots?: string[]; hands?: string }),
  rangeCells: (rng, p) => rangeCells(rng, p as { positions?: OpenPosition[] }),
  sortOpenWidth: (rng) => sortOpenWidth(rng),
  openPercentQuiz: (rng) => openPercentQuiz(rng),
  dominationQuiz: (rng) => dominationQuiz(rng),
  // Unit 4: pot odds & outs
  countOuts: (rng, p) => countOuts(rng, p as { boardSize?: 3 | 4 }),
  ruleOf24: (rng) => ruleOf24(rng),
  potOdds: (rng) => potOdds(rng),
  callOrFold: (rng) => callOrFold(rng),
  // Unit 5: postflop basics
  boardTexture: (rng) => boardTexture(rng),
  madeHandQuiz: (rng) => madeHandQuiz(rng),
  // Unit 6: bluffing
  breakevenQuiz: (rng) => breakevenQuiz(rng),
  bluffOrGiveUp: (rng) => bluffOrGiveUp(rng),
  nutBlocker: (rng) => nutBlocker(rng),
  // Unit 7: reading opponents
  playerTypeQuiz: (rng) => playerTypeQuiz(rng),
  adjustmentQuiz: (rng) => adjustmentQuiz(rng),
  // Unit 8: bankroll & mindset
  buyInCount: (rng) => buyInCount(rng),
  stakeForRoll: (rng) => stakeForRoll(rng),
}
