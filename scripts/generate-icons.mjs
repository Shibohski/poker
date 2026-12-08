// Renders public/favicon.svg into the PNG icons the PWA manifest needs.
// Usage: node scripts/generate-icons.mjs
import { chromium } from '@playwright/test'
import { readFile } from 'node:fs/promises'

const svg = await readFile(new URL('../public/favicon.svg', import.meta.url), 'utf8')
const targets = [
  { file: 'pwa-192.png', size: 192, pad: 0 },
  { file: 'pwa-512.png', size: 512, pad: 0 },
  { file: 'apple-touch-icon.png', size: 180, pad: 0 },
  // Maskable icons need a safe zone: draw the icon at 80% on a full-bleed felt background.
  { file: 'pwa-maskable-512.png', size: 512, pad: 0.1 },
]

const browser = await chromium.launch()
const page = await browser.newPage()
for (const { file, size, pad } of targets) {
  const inner = Math.round(size * (1 - pad * 2))
  await page.setViewportSize({ width: size, height: size })
  await page.setContent(
    `<html><body style="margin:0;width:${size}px;height:${size}px;display:grid;place-items:center;background:${pad ? '#0F7A4F' : 'transparent'}">
      <div style="width:${inner}px;height:${inner}px">${svg.replace('<svg ', `<svg width="${inner}" height="${inner}" `)}</div>
    </body></html>`,
  )
  await page.screenshot({ path: `public/${file}`, omitBackground: !pad })
  console.log('wrote public/' + file)
}
await browser.close()
