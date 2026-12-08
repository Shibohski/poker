import { expect, test } from '@playwright/test'

const SHOTS = process.env.SCREENSHOT_DIR

test('engine lab evaluates hands, computes equity and edits ranges', async ({ page }) => {
  await page.goto('/dev/engine')
  const results = page.getByTestId('equity-results')

  // Default turn spot: AK has exactly 10 outs of 44 against a set of queens.
  await expect(results).toContainText('Three of a Kind, Queens')
  await expect(results).toContainText('22.7%')
  await expect(results).toContainText('Exact: all 44 runouts')
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/05-engine-lab-equity.png` })

  // Complete the board with the T of spades: royal flush.
  await page.getByLabel('Board (0, 3, 4 or 5 cards)').fill('Qs Js 2c 3h Ts')
  await expect(results).toContainText('Royal Flush')
  await expect(results).toContainText('100.0%')

  // Preflop falls back to Monte Carlo.
  await page.getByLabel('Board (0, 3, 4 or 5 cards)').fill('')
  await expect(results).toContainText('Monte Carlo')

  // Invalid input shows an error instead of crashing.
  await page.getByLabel('Hero').fill('As As')
  await expect(page.getByText('Duplicate card As')).toBeVisible()

  // Range grid: tapping a cell updates the notation and combo count.
  const rangeInput = page.getByLabel('Range (tap the grid to edit)')
  await rangeInput.fill('QQ+')
  await expect(page.getByText('18 combos')).toBeVisible()
  await page.getByRole('button', { name: 'AKs', exact: true }).click()
  await expect(rangeInput).toHaveValue('QQ+, AKs')
  await expect(page.getByText('22 combos')).toBeVisible()
  await rangeInput.fill('22+, A2s+, KTs+, QTs+, JTs, T9s, 98s, ATo+, KJo+')
  await page.getByRole('heading', { name: 'Range notation' }).scrollIntoViewIfNeeded()
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/06-engine-lab-range.png` })
})
