import { expect, type Page } from '@playwright/test'
import { LESSON_CONTENT } from '../../src/content/lessons'
import { isExercise, type Exercise, type LessonItem } from '../../src/content/schema'
import { cardName, type Card } from '../../src/engine/cards'
import { buildItems } from '../../src/lesson/build'
import { solve } from '../../src/lesson/grade'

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

/** A deliberately wrong answer for a choice-style exercise. */
export function wrongChoice(e: Exercise): number {
  const right = solve(e) as number
  return right === 0 ? 1 : 0
}

/** Click through one exercise with the given answer (option index or cards). */
export async function answer(page: Page, choice: number | Card[]) {
  if (Array.isArray(choice)) {
    for (const c of choice) await page.getByRole('button', { name: cardName(c), exact: true }).click()
  } else {
    await page.getByTestId(`choice-${choice}`).click()
  }
  await page.getByRole('button', { name: 'Check' }).click()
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
  const items = lessonItems(lessonId, seed)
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
    const miss = opts.missFirst && !missed && item.kind !== 'buildHand'
    await answer(page, miss ? wrongChoice(item) : solve(item))
    await expect(page.getByTestId('feedback')).toHaveAttribute('data-correct', String(!miss))
    await opts.onScreen?.(step, 'feedback')
    await page.getByTestId('feedback').getByRole('button', { name: 'Continue' }).click()
    if (miss) {
      missed = true
      queue.push(index)
    }
  }
}
