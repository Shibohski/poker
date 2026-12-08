import { expect, test } from '@playwright/test'
import { isExercise } from '../../src/content/schema'
import { lessonItems, playLesson } from './helpers'

const SHOTS = process.env.SCREENSHOT_DIR

test('play lesson 1.1 start to finish, including a retry of a missed question', async ({ page }) => {
  const seed = 7
  await page.goto(`/lesson/u1l1?seed=${seed}`)
  await playLesson(page, 'u1l1', seed, { missFirst: true })
  await expect(page.getByRole('heading', { name: /Lesson complete!|Perfect lesson!/ })).toBeVisible()
  await expect(page.getByText('Lesson complete!')).toBeVisible() // one miss → not perfect
  if (SHOTS) {
    await page.waitForTimeout(500)
    await page.screenshot({ path: `${SHOTS}/p2-04-complete.png` })
  }
  await page.getByRole('button', { name: 'Continue' }).click()
  await expect(page).toHaveURL(/\/$/)
})

test('every Unit 1 lesson can be completed with correct answers', async ({ page }) => {
  test.setTimeout(90_000) // five full lessons back to back
  for (const id of ['u1l2', 'u1l3', 'u1l4', 'u1cp']) {
    await page.goto(`/lesson/${id}?seed=11`)
    await playLesson(page, id, 11)
    await expect(page.getByRole('heading', { name: 'Perfect lesson!' })).toBeVisible()
  }
})

test('screenshots of each exercise type', async ({ page }) => {
  test.skip(!SHOTS, 'only when collecting screenshots')
  test.setTimeout(90_000)
  const settle = () => page.waitForTimeout(450) // let slide-in / sheet animations finish
  const shots: [lesson: string, name: string, match: (id: string) => boolean][] = [
    ['u1l2', 'p2-01-build-hand', (id) => id.startsWith('buildHand')],
    ['u1l3', 'p2-02-hand-vs-hand', (id) => id === 'u1l3-ak-vs-kq'],
    ['u1l4', 'p2-03-find-the-nuts', (id) => id.startsWith('findTheNuts')],
    ['u1l2', 'p2-05-pick-best-hand', (id) => id.startsWith('pickBestHand')],
  ]
  for (const [lesson, name, match] of shots) {
    const items = lessonItems(lesson, 3)
    const target = items.findIndex((it) => isExercise(it) && match(it.id))
    await page.goto(`/lesson/${lesson}?seed=3`)
    await playLesson(page, lesson, 3, {
      onScreen: async (step, stage) => {
        if (step !== target) return
        await settle()
        await page.screenshot({ path: `${SHOTS}/${name}-${stage}.png` })
      },
    })
  }
})
