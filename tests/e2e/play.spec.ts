import { expect, type Page, test } from '@playwright/test'
import { onboard } from './helpers'

const SHOTS = process.env.SCREENSHOT_DIR
const settle = (page: Page) => page.waitForTimeout(450)

test('play a 5-hand match against a bot with coaching', async ({ page }) => {
  test.setTimeout(120_000)
  await onboard(page)
  await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Practice' }).click()
  await page.getByTestId('play-card').click()
  await expect(page.getByRole('heading', { name: 'Play a match' })).toBeVisible()
  if (SHOTS) await settle(page).then(() => page.screenshot({ path: `${SHOTS}/p7-01-lobby.png` }))
  await page.getByTestId('bot-gulp').click()
  await expect(page.getByText('Hand 1 of 5')).toBeVisible()

  // Replay with a fixed seed so the deal is reproducible.
  await page.goto('/play/gulp?seed=12')
  const actOrNext = page.getByTestId('act-passive').or(page.getByTestId('next-hand'))
  let decisions = 0
  let shotCoach = false
  let shotShowdown = false
  for (let step = 0; step < 120; step++) {
    await actOrNext.first().waitFor()
    const next = page.getByTestId('next-hand')
    if (await next.isVisible()) {
      if (SHOTS && !shotShowdown && (await page.getByTestId('hand-result').textContent())?.includes('You:')) {
        shotShowdown = true
        await settle(page).then(() => page.screenshot({ path: `${SHOTS}/p7-03-showdown.png` }))
      }
      const last = (await next.textContent()) === 'See results'
      await next.click()
      if (last) break
      continue
    }
    // First decision of the match: raise, to see the bet sizes and the coach.
    if (decisions === 0) {
      if (SHOTS) await settle(page).then(() => page.screenshot({ path: `${SHOTS}/p7-02-decision.png` }))
      await page.getByTestId('act-size-0').click()
    } else await page.getByTestId('act-passive').click()
    decisions++
    await expect(page.getByTestId('coach').first()).toBeVisible()
    if (SHOTS && !shotCoach && decisions === 2) {
      shotCoach = true
      await settle(page).then(() => page.screenshot({ path: `${SHOTS}/p7-04-coach.png` }))
    }
  }
  await expect(page.getByRole('heading', { name: /Match complete!|Flawless match!/ })).toBeVisible()
  await expect(page.getByText(/^vs Gulp the pelican: [+-]?[\d.]+bb$/)).toBeVisible()
  if (SHOTS) await settle(page).then(() => page.screenshot({ path: `${SHOTS}/p7-05-summary.png`, fullPage: true }))
  await page.getByRole('button', { name: 'Continue' }).click()
  await expect(page.getByRole('heading', { name: 'Play a match' })).toBeVisible()
  await expect(page.getByTestId('daily-xp')).not.toHaveAccessibleName(/^0 of/)
})
