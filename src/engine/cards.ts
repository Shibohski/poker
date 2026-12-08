/**
 * Cards are compact integers 0..51: card = (rank - 2) * 4 + suit.
 *   rank: 2..14 (14 = Ace)    suit: 0 = spades, 1 = hearts, 2 = diamonds, 3 = clubs
 * String form is rank char + suit char, e.g. "As", "Td", "7c".
 */

export type Card = number
export type Suit = 0 | 1 | 2 | 3

export const RANK_CHARS = '23456789TJQKA'
export const SUIT_CHARS = 'shdc'

export const ACE = 14
export const KING = 13
export const QUEEN = 12
export const JACK = 11
export const TEN = 10

export const SUIT_NAMES = ['spades', 'hearts', 'diamonds', 'clubs'] as const
export const SUIT_SYMBOLS = ['♠', '♥', '♦', '♣'] as const

const RANK_NAMES: Record<number, [singular: string, plural: string]> = {
  2: ['Two', 'Twos'],
  3: ['Three', 'Threes'],
  4: ['Four', 'Fours'],
  5: ['Five', 'Fives'],
  6: ['Six', 'Sixes'],
  7: ['Seven', 'Sevens'],
  8: ['Eight', 'Eights'],
  9: ['Nine', 'Nines'],
  10: ['Ten', 'Tens'],
  11: ['Jack', 'Jacks'],
  12: ['Queen', 'Queens'],
  13: ['King', 'Kings'],
  14: ['Ace', 'Aces'],
}

export const rankOf = (card: Card): number => (card >> 2) + 2
export const suitOf = (card: Card): Suit => (card & 3) as Suit
export const makeCard = (rank: number, suit: Suit): Card => (rank - 2) * 4 + suit

export function rankName(rank: number, plural = false): string {
  const names = RANK_NAMES[rank]
  if (!names) throw new Error(`Invalid rank ${rank}`)
  return plural ? names[1] : names[0]
}

export const rankChar = (rank: number): string => RANK_CHARS[rank - 2]

/** Parse a rank character ("A", "t", "10" → 10). Returns 0 if invalid. */
export function parseRank(ch: string): number {
  if (ch === '10') return TEN
  const i = RANK_CHARS.indexOf(ch.toUpperCase())
  return i < 0 ? 0 : i + 2
}

export function parseCard(text: string): Card {
  const t = text.trim()
  const rank = parseRank(t.slice(0, -1))
  const suit = SUIT_CHARS.indexOf(t.slice(-1).toLowerCase())
  if (!rank || suit < 0) throw new Error(`Invalid card "${text}"`)
  return makeCard(rank, suit as Suit)
}

/**
 * Parse a list of cards: "As Kd", "As,Kd" or "AsKd". Throws on invalid or duplicate cards.
 */
export function parseCards(text: string): Card[] {
  const compact = text.replace(/[\s,]+/g, '')
  if (!compact) return []
  const tokens = compact.match(/(10|[2-9TJQKA])[shdc]/gi)
  if (!tokens || tokens.join('').length !== compact.length) throw new Error(`Invalid cards "${text}"`)
  const cards = tokens.map(parseCard)
  assertNoDuplicates(cards)
  return cards
}

export function cardToString(card: Card): string {
  return RANK_CHARS[card >> 2] + SUIT_CHARS[card & 3]
}

export const cardsToString = (cards: readonly Card[]): string => cards.map(cardToString).join(' ')

/** Display form with suit symbols, e.g. "A♠ 10♥". */
export function prettyCard(card: Card): string {
  const rank = rankOf(card)
  return (rank === 10 ? '10' : RANK_CHARS[rank - 2]) + SUIT_SYMBOLS[suitOf(card)]
}

export const prettyCards = (cards: readonly Card[]): string => cards.map(prettyCard).join(' ')

export function cardName(card: Card): string {
  return `${rankName(rankOf(card))} of ${SUIT_NAMES[suitOf(card)]}`
}

export function fullDeck(): Card[] {
  return Array.from({ length: 52 }, (_, i) => i)
}

/** Deck minus the given cards. */
export function remainingDeck(dead: readonly Card[]): Card[] {
  const out = new Set(dead)
  return fullDeck().filter((c) => !out.has(c))
}

export function assertNoDuplicates(cards: readonly Card[]): void {
  const seen = new Set<Card>()
  for (const c of cards) {
    if (c < 0 || c > 51 || !Number.isInteger(c)) throw new Error(`Invalid card value ${c}`)
    if (seen.has(c)) throw new Error(`Duplicate card ${cardToString(c)}`)
    seen.add(c)
  }
}
