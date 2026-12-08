import { expect, type Page } from '@playwright/test'
import { LESSON_CONTENT } from '../../src/content/lessons'
import { isExercise, type Exercise, type LessonItem } from '../../src/content/schema'
import { cardName, type Card } from '../../src/engine/cards'
import { buildItems } from '../../src/lesson/build'
import { type Answer, solve } from '../../src/lesson/grade'
import { POSITIONS } from '../../src/engine/positions'

/** Rebuild the exact items the app shows for `?seed=` (the builder is deterministic). */
export function lessonItems(lessonId: string, seed: number): LessonItem[] {
  return buildItems(LESSON_CONTENT[lessonId], seed)
}

/** Click through first-run onboarding (picks the default 20 XP goal unless told otherwise). */
export async function onboard(page: Page, goal?: RegExp) {
  await page.goto('/')
  await page.getByRole('button', { name: "Let's go" }).click()
  if (goal) await page.getByRole('button', { name: goal }).click()
  await page.getByRole('button', { name: 'Continue' }).click()
  await page.getByRole('button', { name: 'Start learning' }).click()
  await expect(page.getByRole('heading', { name: 'Hand Rankings' })).toBeVisible()
}

/** Exercise kinds answered by tapping one option. */
const CHOICE_KINDS = new Set(['multipleChoice', 'pickBestHand', 'handVsHand', 'actionDecision', 'pickSeat'])

/** A deliberately wrong answer for a single-choice exercise. */
export function wrongChoice(e: Exercise): number {
  const right = solve(e) as number
  return right === 0 ? 1 : 0
}

export const canMiss = (e: Exercise) => CHOICE_KINDS.has(e.kind)

/** Click through one exercise with the given answer, then press Check. */
export async function answer(page: Page, e: Exercise, choice: Answer) {
  switch (e.kind) {
    case 'buildHand':
      for (const c of choice as Card[]) await page.getByRole('button', { name: cardName(c), exact: true }).click()
      break
    case 'pickSeat':
      await page.locator(`button[data-seat="${POSITIONS[choice as number]}"]`).click()
      break
    case 'sort': {
      // Selection sort with the arrow buttons: bring item i up to row i.
      const order = [...(e.start ?? e.items.map((_, i) => i))]
      for (const [target, item] of (choice as number[]).entries()) {
        for (let at = order.indexOf(item); at > target; at--) {
          await page.getByRole('button', { name: `Move ${e.items[item]} up`, exact: true }).click()
          ;[order[at - 1], order[at]] = [order[at], order[at - 1]]
        }
      }
      break
    }
    case 'rangeCells':
      for (const hc of choice as string[]) await page.getByRole('group', { name: 'Candidate hands' }).getByRole('button', { name: hc, exact: true }).click()
      break
    default:
      await page.getByTestId(`choice-${choice as number}`).click()
  }
  await page.getByRole('button', { name: 'Check', exact: true }).click()
}

/**
 * Play a whole lesson. `missFirst` answers the first exercise wrongly once, which
 * re-queues it at the end (exercising the retry path).
 */
export interface PlayOptions {
  missFirst?: boolean
  /** Hook for screenshots: called when an item is on screen, and again once its feedback shows. */
  onScreen?: (step: number, stage: 'question' | 'feedback') => Promise<void>
}

export async function playLesson(page: Page, lessonId: string, seed: number, opts: PlayOptions = {}) {
  await playItems(page, lessonItems(lessonId, seed), opts)
}

/** Play a list of items exactly as the app shows them. */
export async function playItems(page: Page, items: LessonItem[], opts: PlayOptions = {}) {
  const queue = items.map((_, i) => i)
  let missed = false
  for (let step = 0; queue.length; step++) {
    const index = queue.shift()!
    const item = items[index]
    await opts.onScreen?.(step, 'question')
    if (!isExercise(item)) {
      await expect(page.getByRole('heading', { name: item.title })).toBeVisible()
      await page.getByRole('button', { name: 'Continue' }).click()
      continue
    }
    const miss = Boolean(opts.missFirst && !missed && canMiss(item))
    await answer(page, item, miss ? wrongChoice(item) : solve(item))
    await expect(page.getByTestId('feedback')).toHaveAttribute('data-correct', String(!miss))
    await opts.onScreen?.(step, 'feedback')
    await page.getByTestId('feedback').getByRole('button', { name: 'Continue' }).click()
    if (miss) {
      missed = true
      queue.push(index)
    }
  }
}
