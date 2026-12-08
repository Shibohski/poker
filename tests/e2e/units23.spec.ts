import { expect, type Page, test } from '@playwright/test'
import { isExercise } from '../../src/content/schema'
import { answer, lessonItems, onboard, playLesson, wrongChoice } from './helpers'

const SHOTS = process.env.SCREENSHOT_DIR
const settle = (page: Page) => page.waitForTimeout(450)

for (const unit of ['u2', 'u3', 'u4', 'u5', 'u6', 'u7', 'u8']) {
  test(`every ${unit} lesson can be completed`, async ({ page }) => {
    test.setTimeout(150_000)
    for (const id of [`${unit}l1`, `${unit}l2`, `${unit}l3`, `${unit}l4`, `${unit}cp`]) {
      await page.goto(`/lesson/${id}?seed=21`)
      await playLesson(page, id, 21, { missFirst: id.endsWith('l1') })
      await expect(page.getByRole('heading', { name: /Lesson complete!|Perfect lesson!/ })).toBeVisible()
    }
  })
}

test('testing out of a unit unlocks the next one; too many mistakes fails it', async ({ page }) => {
  test.setTimeout(90_000)
  await onboard(page)
  await expect(page.locator('section[data-unit-status="locked"]').first()).toContainText('Positions & Betting')
  if (SHOTS) await settle(page).then(() => page.screenshot({ path: `${SHOTS}/p4-06-path-testout.png` }))

  // Fail: three wrong answers end the test-out without costing hearts.
  const failSeed = 4
  const items = lessonItems('u2cp', failSeed).filter(isExercise)
  await page.goto(`/lesson/u2cp?testout=1&seed=${failSeed}`)
  for (const e of items.slice(0, 3)) {
    await answer(page, e, wrongChoice(e))
    await page.getByTestId('feedback').getByRole('button', { name: 'Continue' }).click()
  }
  await expect(page.getByRole('heading', { name: 'Not this time' })).toBeVisible()
  await page.getByRole('link', { name: 'Back to path' }).click()
  await expect(page.getByTestId('hearts')).toHaveAccessibleName('5 hearts')

  // Pass: Unit 1 and 2 lessons are all marked done, Unit 3 opens.
  await page.goto('/lesson/u2cp?testout=1&seed=6')
  await playLesson(page, 'u2cp', 6)
  await expect(page.getByText('Unit 2 tested out: Positions & Betting')).toBeVisible()
  await page.getByRole('button', { name: 'Continue' }).click()
  await expect(page.getByRole('link', { name: 'Start lesson: Hand families & notation' })).toBeVisible()
  await expect(page.locator('section[data-unit-status="done"]')).toHaveCount(2)
})

test('screenshots of the table exercises', async ({ page }) => {
  test.skip(!SHOTS, 'only when collecting screenshots')
  test.setTimeout(120_000)
  const shots: [lesson: string, name: string, kind: string][] = [
    ['u2l1', 'p4-01-pick-seat', 'pickSeat'],
    ['u2l2', 'p4-02-sort', 'sort'],
    ['u3l2', 'p4-03-open-or-fold', 'actionDecision'],
    ['u3l3', 'p4-04-facing-open', 'actionDecision'],
    ['u3l2', 'p4-05-range-cells', 'rangeCells'],
  ]
  for (const [lesson, name, kind] of shots) {
    const items = lessonItems(lesson, 2)
    const target = items.findIndex((it) => isExercise(it) && it.kind === kind)
    await page.goto(`/lesson/${lesson}?seed=2`)
    await playLesson(page, lesson, 2, {
      onScreen: async (step, stage) => {
        if (step !== target) return
        await settle(page)
        await page.screenshot({ path: `${SHOTS}/${name}-${stage}.png` })
      },
    })
  }
})

test('screenshots of the odds exercises', async ({ page }) => {
  test.skip(!SHOTS, 'only when collecting screenshots')
  test.setTimeout(120_000)
  const shots: [lesson: string, name: string, gen: string][] = [
    ['u4l1', 'p6-01-count-outs', 'countOuts'],
    ['u4l2', 'p6-02-rule-of-24', 'ruleOf24'],
    ['u4l3', 'p6-03-pot-odds', 'potOdds'],
    ['u4l4', 'p6-04-call-or-fold', 'callOrFold'],
  ]
  for (const [lesson, name, gen] of shots) {
    const items = lessonItems(lesson, 3)
    const target = items.findIndex((it) => isExercise(it) && it.id.startsWith(`${gen}-`))
    await page.goto(`/lesson/${lesson}?seed=3`)
    await playLesson(page, lesson, 3, {
      onScreen: async (step, stage) => {
        if (step !== target) return
        await settle(page)
        await page.screenshot({ path: `${SHOTS}/${name}-${stage}.png` })
      },
    })
  }
})

test('screenshots of units 5 and 6', async ({ page }) => {
  test.skip(!SHOTS, 'only when collecting screenshots')
  test.setTimeout(150_000)
  const shots: [lesson: string, name: string, id: string][] = [
    ['u5l1', 'p8-01-board-texture', 'boardTexture-'],
    ['u5l2', 'p8-02-made-hand', 'madeHandQuiz-'],
    ['u5l3', 'p8-03-cbet', 'u5l3-bluff-candidate'],
    ['u6l2', 'p8-04-bluff-or-give-up', 'bluffOrGiveUp-'],
    ['u6l4', 'p8-05-blocker', 'nutBlocker-'],
  ]
  for (const [lesson, name, id] of shots) {
    const items = lessonItems(lesson, 3)
    const target = items.findIndex((it) => isExercise(it) && it.id.startsWith(id))
    await page.goto(`/lesson/${lesson}?seed=3`)
    await playLesson(page, lesson, 3, {
      onScreen: async (step, stage) => {
        if (step !== target) return
        await settle(page)
        await page.screenshot({ path: `${SHOTS}/${name}-${stage}.png` })
      },
    })
  }
})

test('screenshots of units 7 and 8', async ({ page }) => {
  test.skip(!SHOTS, 'only when collecting screenshots')
  test.setTimeout(150_000)
  const shots: [lesson: string, name: string, id: string][] = [
    ['u7l1', 'p9-01-player-type', 'playerTypeQuiz-'],
    ['u7l4', 'p9-02-vs-gulp', 'u7l4-gulp'],
    ['u8l2', 'p9-03-bankroll', 'stakeForRoll-'],
    ['u8l4', 'p9-04-healthy-play', 'u8l4-tip'],
  ]
  for (const [lesson, name, id] of shots) {
    const items = lessonItems(lesson, 3)
    const target = items.findIndex((it) => it.id.startsWith(id))
    await page.goto(`/lesson/${lesson}?seed=3`)
    await playLesson(page, lesson, 3, {
      onScreen: async (step, stage) => {
        if (step !== target) return
        await settle(page)
        await page.screenshot({ path: `${SHOTS}/${name}-${stage}.png` })
      },
    })
  }
})

test('the path ends with a practice / play card once every unit is out', async ({ page }) => {
  await onboard(page)
  await expect(page.locator('section[data-unit-status]')).toHaveCount(8)
  const end = page.getByTestId('path-end')
  await end.scrollIntoViewIfNeeded()
  await expect(end.getByRole('link', { name: 'Play a match' })).toBeVisible()
  if (SHOTS) await settle(page).then(() => page.screenshot({ path: `${SHOTS}/p9-05-path-end.png` }))
})
