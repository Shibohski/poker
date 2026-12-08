import { expect, test } from '@playwright/test'
import { isExercise } from '../../src/content/schema'
import { solve } from '../../src/lesson/grade'
import { answer, canMiss, lessonItems, onboard, playLesson, wrongChoice } from './helpers'

const SHOTS = process.env.SCREENSHOT_DIR
const settle = (page: import('@playwright/test').Page) => page.waitForTimeout(500)

test('onboard → lesson → XP, streak and unlocks survive a reload', async ({ page }) => {
  await page.goto('/')
  await expect(page).toHaveURL(/\/welcome$/)
  await expect(page.getByRole('heading', { name: "Hi, I'm Bandit!" })).toBeVisible()
  if (SHOTS) await settle(page).then(() => page.screenshot({ path: `${SHOTS}/p3-01-welcome.png` }))
  await page.getByRole('button', { name: "Let's go" }).click()
  await page.getByRole('button', { name: /Casual/ }).click()
  if (SHOTS) await settle(page).then(() => page.screenshot({ path: `${SHOTS}/p3-02-goal.png` }))
  await page.getByRole('button', { name: 'Continue' }).click()
  await page.getByRole('button', { name: 'Start learning' }).click()

  await expect(page.getByTestId('streak')).toHaveAccessibleName('0 day streak')
  await expect(page.getByTestId('daily-xp')).toHaveAccessibleName('0 of 10 XP today')

  await page.getByRole('link', { name: 'Start lesson: The ladder' }).click()
  await expect(page).toHaveURL(/\/lesson\/u1l1$/)
  // Replay with a fixed seed so the test knows the answers.
  await page.goto('/lesson/u1l1?seed=5')
  await playLesson(page, 'u1l1', 5)
  await expect(page.getByRole('heading', { name: 'Perfect lesson!' })).toBeVisible()
  const rewards = page.getByTestId('rewards')
  await expect(rewards).toContainText('Daily goal complete!')
  await expect(rewards).toContainText('1-day streak!')
  if (SHOTS) await page.waitForTimeout(1200).then(() => page.screenshot({ path: `${SHOTS}/p3-03-complete.png` }))
  await page.getByRole('button', { name: 'Continue' }).click()

  const xpLabel = /^(1[5-9]|2\d) of 10 XP today$/
  await expect(page.getByTestId('streak')).toHaveAccessibleName('1 day streak')
  await expect(page.getByTestId('daily-xp')).toHaveAccessibleName(xpLabel)
  await expect(page.getByRole('link', { name: 'Replay lesson: The ladder' })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Start lesson: Best 5 of 7' })).toBeVisible()
  if (SHOTS) await settle(page).then(() => page.screenshot({ path: `${SHOTS}/p3-04-path-progress.png` }))

  await page.reload()
  await expect(page.getByTestId('streak')).toHaveAccessibleName('1 day streak')
  await expect(page.getByTestId('daily-xp')).toHaveAccessibleName(xpLabel)
  await expect(page.getByRole('link', { name: 'Start lesson: Best 5 of 7' })).toBeVisible()
})

test('wrong answers cost hearts; running out ends the lesson', async ({ page }) => {
  await onboard(page)
  await expect(page.getByTestId('hearts')).toHaveAccessibleName('5 hearts')
  const seed = 9
  const items = lessonItems('u1l1', seed)
  await page.goto(`/lesson/u1l1?seed=${seed}`)
  // Miss every exercise (they re-queue) until all five hearts are gone.
  const queue = items.map((_, i) => i)
  for (let lost = 0; lost < 5; ) {
    const index = queue.shift()!
    const item = items[index]
    if (!isExercise(item)) {
      await page.getByRole('button', { name: 'Continue' }).click()
      continue
    }
    if (!canMiss(item)) {
      // e.g. sort exercises: answer correctly and move on.
      await answer(page, item, solve(item))
      await page.getByTestId('feedback').getByRole('button', { name: 'Continue' }).click()
      continue
    }
    await answer(page, item, wrongChoice(item))
    await expect(page.getByTestId('feedback')).toHaveAttribute('data-correct', 'false')
    lost++
    await expect(page.getByLabel(`${5 - lost} hearts left`)).toBeVisible()
    await page.getByTestId('feedback').getByRole('button', { name: 'Continue' }).click()
    queue.push(index)
  }
  await expect(page.getByRole('heading', { name: 'Out of hearts' })).toBeVisible()
  await expect(page.getByTestId('out-of-hearts')).toContainText(/3h 5\dm|4h 0m/)
  if (SHOTS) await settle(page).then(() => page.screenshot({ path: `${SHOTS}/p3-05-out-of-hearts.png` }))

  // One tap turns on unlimited hearts, and the same lesson carries on.
  await page.getByRole('button', { name: 'Turn on unlimited hearts' }).click()
  await expect(page.getByTestId('out-of-hearts')).toHaveCount(0)
  await page.getByTestId('feedback').getByRole('button', { name: 'Continue' }).click()
  await expect(page.getByRole('button', { name: 'Check', exact: true })).toBeVisible()
  await expect(page.getByLabel(/hearts left/)).toHaveCount(0)

  // The top-bar hearts open a sheet with the same switch.
  await page.goto('/')
  await expect(page.getByTestId('hearts')).toHaveAccessibleName('Unlimited hearts')
  await page.getByTestId('hearts').click()
  const sheet = page.getByRole('dialog', { name: 'Hearts' })
  await expect(sheet.getByRole('switch', { name: /Unlimited hearts/ })).toBeChecked()
  if (SHOTS) await settle(page).then(() => page.screenshot({ path: `${SHOTS}/p10-01-hearts-sheet.png` }))
  await sheet.getByRole('switch', { name: /Unlimited hearts/ }).uncheck({ force: true })
  await expect(sheet).toContainText('0 of 5 left')
  await page.keyboard.press('Escape')
  await expect(sheet).toHaveCount(0)
  await expect(page.getByTestId('hearts')).toHaveAccessibleName('0 hearts')
})

