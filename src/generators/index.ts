import type { Exercise } from '../content/schema'
import type { Rng } from '../engine/rng'
import { buildHand, findTheNuts, handVsHand, type HandVsHandMode, nameTheHand, type NameTheHandParams, pickBestHand, whichBeats } from './rankings'

export type Generator = (rng: Rng, params: Record<string, unknown>) => Exercise

/** Generators addressable from lesson content by name. */
export const GENERATORS: Record<string, Generator> = {
  nameTheHand: (rng, p) => nameTheHand(rng, p as NameTheHandParams),
  whichBeats: (rng) => whichBeats(rng),
  pickBestHand: (rng, p) => pickBestHand(rng, p as { hands?: number }),
  handVsHand: (rng, p) => handVsHand(rng, p as { mode?: HandVsHandMode }),
  buildHand: (rng) => buildHand(rng),
  findTheNuts: (rng, p) => findTheNuts(rng, p as { boardSize?: 3 | 4 | 5 }),
}
