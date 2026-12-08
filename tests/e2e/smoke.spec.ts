import { expect, test } from '@playwright/test'

const SHOTS = process.env.SCREENSHOT_DIR

test('path → lesson → back, and every tab renders', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Hand Rankings' })).toBeVisible()
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/01-path.png` })

  await page.getByRole('link', { name: 'Start lesson: The ladder' }).click()
  await expect(page).toHaveURL(/\/lesson\/u1l1$/)
  await expect(page.getByRole('heading', { name: 'The ladder' })).toBeVisible()
  await page.getByRole('button', { name: 'Quit lesson' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Quit lesson' }).click()
  await expect(page).toHaveURL(/\/$/)

  for (const [tab, heading] of [
    ['Practice', 'Practice'],
    ['League', 'Practice League'],
    ['Profile', 'Your profile'],
  ] as const) {
    await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: tab }).click()
    await expect(page.getByRole('heading', { name: heading })).toBeVisible()
  }
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/03-profile-tab.png` })
})

test('PWA manifest and service worker are served', async ({ page, request }) => {
  const manifest = await (await request.get('/manifest.webmanifest')).json()
  expect(manifest.short_name).toBe('Felt')
  expect(manifest.icons).toHaveLength(3)
  await page.goto('/')
  const swReady = await page.evaluate(async () => {
    const reg = await navigator.serviceWorker.ready
    return Boolean(reg.active)
  })
  expect(swReady).toBe(true)
})

test('dark mode uses the dark palette', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' })
  await page.goto('/')
  const bg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor)
  expect(bg).toBe('rgb(14, 26, 21)')
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/04-path-dark.png` })
})
