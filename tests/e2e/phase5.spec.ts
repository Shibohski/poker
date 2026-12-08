import { readFile } from 'node:fs/promises'
import { expect, type Page, test } from '@playwright/test'
import type { Exercise } from '../../src/content/schema'
import { addDays, dateKey } from '../../src/game/dates'
import { weekOf } from '../../src/game/league'
import { newProgress, PROGRESS_VERSION, type Progress } from '../../src/game/progress'
import { onboard, playItems, playLesson } from './helpers'

const SHOTS = process.env.SCREENSHOT_DIR
const settle = (page: Page) => page.waitForTimeout(500)
const shot = async (page: Page, name: string) => {
  if (!SHOTS) return
  await settle(page)
  await page.screenshot({ path: `${SHOTS}/${name}.png` })
}
const tab = (page: Page, name: string) => page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name }).click()

/** Restore a backup from the welcome screen (a fresh install). */
async function restoreBackup(page: Page, json: string) {
  if (!page.url().endsWith('/welcome')) await page.goto('/')
  await expect(page).toHaveURL(/\/welcome$/)
  await page.getByTestId('restore-file').setInputFiles({ name: 'backup.json', mimeType: 'application/json', buffer: Buffer.from(json) })
  await expect(page.getByRole('heading', { name: 'Hand Rankings' })).toBeVisible()
}
const backupOf = (progress: Progress) => JSON.stringify({ app: 'felt', version: PROGRESS_VERSION, exportedAt: new Date().toISOString(), progress })

test('practice: skills list, a full review session, and a heart back', async ({ page }) => {
  test.setTimeout(90_000)
  await onboard(page)
  await tab(page, 'Practice')
  await expect(page.getByText('Finish your first lesson')).toBeVisible()

  await page.goto('/lesson/u1l1?seed=3')
  await playLesson(page, 'u1l1', 3, { missFirst: true })
  await page.getByRole('button', { name: 'Continue' }).click()
  await expect(page.getByTestId('hearts')).toHaveAccessibleName('4 hearts')

  await tab(page, 'Practice')
  await expect(page.getByTestId('skills').getByRole('listitem')).not.toHaveCount(0)
  await shot(page, 'p5-01-practice')

  await page.goto('/practice/session?seed=8')
  await page.waitForFunction(() => Boolean((window as unknown as { __feltItems?: unknown }).__feltItems))
  const items = await page.evaluate(() => (window as unknown as { __feltItems: Exercise[] }).__feltItems)
  expect(items).toHaveLength(10)
  await playItems(page, items)
  await expect(page.getByRole('heading', { name: 'Perfect practice!' })).toBeVisible()
  await expect(page.getByTestId('rewards')).toContainText('+1 heart for practising')
  await page.getByRole('button', { name: 'Continue' }).click()
  await expect(page).toHaveURL(/\/practice$/)
  await expect(page.getByTestId('hearts')).toHaveAccessibleName('5 hearts')
})

test('profile, badges, league and settings', async ({ page }) => {
  test.setTimeout(90_000)
  await onboard(page)
  await page.goto('/lesson/u1l1?seed=5')
  await playLesson(page, 'u1l1', 5)
  await expect(page.getByTestId('rewards')).toContainText('Badge earned: First Hand')
  await page.getByRole('button', { name: 'Continue' }).click()

  await tab(page, 'Profile')
  await expect(page.getByTestId('level')).toContainText('Level 1')
  await expect(page.getByTestId('badges').locator('[data-earned="true"]')).toHaveCount(2) // First Hand + Flawless
  await expect(page.getByRole('img', { name: /XP over the last 7 days/ })).toBeVisible()
  await shot(page, 'p5-02-profile')
  await page.getByRole('list', { name: 'Streak calendar, last 5 weeks' }).scrollIntoViewIfNeeded()
  await shot(page, 'p5-03-profile-badges')

  await tab(page, 'League')
  await expect(page.getByRole('heading', { name: 'Penny League' })).toBeVisible()
  await expect(page.getByTestId('standings').getByRole('listitem')).toHaveCount(15)
  await expect(page.locator('[data-you]')).toContainText(/You\s*\d+ XP/)
  await page.getByRole('heading', { name: 'Penny League' }).scrollIntoViewIfNeeded()
  await shot(page, 'p5-04-league')

  // Settings: unlimited hearts shows ∞; a new goal updates the top bar.
  await page.goto('/settings')
  await page.getByRole('switch', { name: /Unlimited hearts/ }).check({ force: true })
  await page.getByRole('group', { name: 'Daily goal' }).getByRole('button', { name: /Intense/ }).click()
  await shot(page, 'p5-05-settings')
  await page.getByRole('link', { name: 'Done' }).click()
  await expect(page.getByTestId('hearts')).toHaveAccessibleName('Unlimited hearts')
  await expect(page.getByTestId('daily-xp')).toHaveAccessibleName(/of 50 XP today/)

  // Export → reset → import restores everything.
  await page.goto('/settings')
  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Export' }).click()
  const file = await (await download).path()
  const exported = await readFile(file, 'utf8')
  expect(JSON.parse(exported).app).toBe('felt')
  await page.getByRole('button', { name: 'Reset all progress' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Reset', exact: true }).click()
  await expect(page).toHaveURL(/\/welcome$/) // the app sends a reset player back to onboarding
  await restoreBackup(page, exported)
  await tab(page, 'Profile')
  await expect(page.getByTestId('badges').locator('[data-earned="true"]')).toHaveCount(2)
})

test('reminders, review nodes and last week’s league result', async ({ page }) => {
  const now = Date.now()
  const today = dateKey(now)
  const yesterday = addDays(today, -1)
  const lastWeek = addDays(weekOf(now), -7)
  const old = now - 12 * 86_400_000
  const p: Progress = {
    ...newProgress(old),
    onboarded: true,
    xp: { total: 400, byDay: { [yesterday]: 30, [addDays(lastWeek, 2)]: 3000 } },
    streak: { current: 3, longest: 3, lastGoalDate: yesterday, freezes: 0, frozenDates: [] },
    goalDays: [addDays(today, -3), addDays(today, -2), yesterday],
    lessons: Object.fromEntries(['u1l1', 'u1l2'].map((id) => [id, { completions: 1, bestAccuracy: 1, lastCompletedAt: old }])),
    concepts: { 'rankings.order': { halfLifeH: 24, lastSeenAt: old, correct: 5, wrong: 0 }, 'rankings.best5': { halfLifeH: 24, lastSeenAt: old, correct: 4, wrong: 1 } },
    league: { weekId: lastWeek, tier: 0, history: [] },
  }
  await restoreBackup(page, backupOf(p))
  await expect(page.getByTestId('reminder')).toContainText('3-day streak is at risk')
  await expect(page.getByRole('link', { name: 'Review lesson: The ladder' })).toBeVisible()
  await shot(page, 'p5-06-path-reminder')
  await page.getByRole('button', { name: 'Dismiss reminder' }).click()
  await expect(page.getByTestId('reminder')).toHaveCount(0)

  await tab(page, 'League')
  await expect(page.getByTestId('league-result')).toContainText('moved up to Nickel')
  await expect(page.getByRole('heading', { name: 'Nickel League' })).toBeVisible()
})
