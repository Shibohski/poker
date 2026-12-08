/**
 * Curriculum outline: units and lesson titles only.
 * Exercises are attached per unit in later phases (src/content/units/*).
 * All strategy content targets 6-max No-Limit Hold'em cash games at 100bb.
 */

export type LessonKind = 'lesson' | 'checkpoint'

export interface LessonOutline {
  id: string
  title: string
  kind: LessonKind
}

export interface UnitOutline {
  id: string
  number: number
  title: string
  description: string
  /** false = planned for v2, shown as "coming soon" on the path */
  available: boolean
  lessons: LessonOutline[]
}

export const curriculum: UnitOutline[] = [
  {
    id: 'u1',
    number: 1,
    title: 'Hand Rankings',
    description: 'A fast refresher: the ladder, best five of seven, kickers and the nuts.',
    available: true,
    lessons: [
      { id: 'u1l1', title: 'The ladder', kind: 'lesson' },
      { id: 'u1l2', title: 'Best 5 of 7', kind: 'lesson' },
      { id: 'u1l3', title: 'Kickers, ties & split pots', kind: 'lesson' },
      { id: 'u1l4', title: "Reading the board: what's the nuts?", kind: 'lesson' },
      { id: 'u1cp', title: 'Checkpoint', kind: 'checkpoint' },
    ],
  },
  {
    id: 'u2',
    number: 2,
    title: 'Positions & Betting',
    description: 'Seat names, who acts when, and why position is worth money.',
    available: true,
    lessons: [
      { id: 'u2l1', title: 'Seat names', kind: 'lesson' },
      { id: 'u2l2', title: 'Who acts when', kind: 'lesson' },
      { id: 'u2l3', title: 'Position = information', kind: 'lesson' },
      { id: 'u2l4', title: 'Betting vocabulary', kind: 'lesson' },
      { id: 'u2cp', title: 'Checkpoint', kind: 'checkpoint' },
    ],
  },
  {
    id: 'u3',
    number: 3,
    title: 'Starting Hands',
    description: 'Hand families, opening ranges by seat, and facing a raise.',
    available: true,
    lessons: [
      { id: 'u3l1', title: 'Hand families & notation', kind: 'lesson' },
      { id: 'u3l2', title: 'Opening ranges by position', kind: 'lesson' },
      { id: 'u3l3', title: 'Facing an open', kind: 'lesson' },
      { id: 'u3l4', title: 'Domination & trouble hands', kind: 'lesson' },
      { id: 'u3cp', title: 'Checkpoint', kind: 'checkpoint' },
    ],
  },
  {
    id: 'u4',
    number: 4,
    title: 'Pot Odds & Outs',
    description: 'Count outs, the rule of 2 and 4, and pot odds vs equity.',
    available: true,
    lessons: [
      { id: 'u4l1', title: 'Counting outs', kind: 'lesson' },
      { id: 'u4l2', title: 'The rule of 2 and 4', kind: 'lesson' },
      { id: 'u4l3', title: 'Pot odds', kind: 'lesson' },
      { id: 'u4l4', title: 'Call or fold?', kind: 'lesson' },
      { id: 'u4cp', title: 'Checkpoint', kind: 'checkpoint' },
    ],
  },
  {
    id: 'u5',
    number: 5,
    title: 'Postflop Basics',
    description: 'Board texture, naming your hand, c-betting, value vs protection.',
    available: true,
    lessons: [
      { id: 'u5l1', title: 'Reading the board', kind: 'lesson' },
      { id: 'u5l2', title: 'What do you have?', kind: 'lesson' },
      { id: 'u5l3', title: 'The continuation bet', kind: 'lesson' },
      { id: 'u5l4', title: 'Value vs protection', kind: 'lesson' },
      { id: 'u5cp', title: 'Checkpoint', kind: 'checkpoint' },
    ],
  },
  {
    id: 'u6',
    number: 6,
    title: 'Bluffing',
    description: 'Fold equity, picking spots, semi-bluffs and blockers.',
    available: true,
    lessons: [
      { id: 'u6l1', title: 'Why bluffs work', kind: 'lesson' },
      { id: 'u6l2', title: 'Picking your spots', kind: 'lesson' },
      { id: 'u6l3', title: 'Semi-bluffs', kind: 'lesson' },
      { id: 'u6l4', title: 'Blockers', kind: 'lesson' },
      { id: 'u6cp', title: 'Checkpoint', kind: 'checkpoint' },
    ],
  },
  { id: 'u7', number: 7, title: 'Reading Opponents', description: 'Player types and bet-sizing tells.', available: false, lessons: [] },
  { id: 'u8', number: 8, title: 'Bankroll & Mindset', description: 'Variance, tilt and discipline.', available: false, lessons: [] },
]
