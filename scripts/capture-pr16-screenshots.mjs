import { chromium } from 'playwright'

const BASE = process.env.GRAPHITE_PREVIEW_URL ?? 'http://127.0.0.1:4173'
const OUT = '/opt/cursor/artifacts'

async function snap(page, name) {
  await page.screenshot({ path: `${OUT}/pr16-${name}.png`, fullPage: false })
}

async function main() {
  const browser = await chromium.launch()
  const page = await browser.newPage({ viewport: { width: 1366, height: 900 } })

  await page.goto(`${BASE}/`)
  await page.waitForTimeout(1200)
  await snap(page, 'dashboard-skeleton-or-loaded')

  await page.evaluate(() => window.__graphiteUiTest?.setSyncStatus('synced'))
  await snap(page, 'sync-indicator-synced')

  const listBtn = page.getByRole('button', { name: /^List$/i }).first()
  if (await listBtn.count()) {
    await listBtn.click()
    await page.waitForTimeout(200)
    await snap(page, 'list-menu-opaque')
    await page.keyboard.press('Escape')
  }

  const priorityBtn = page.getByRole('button', { name: /^Priority$/i }).first()
  if (await priorityBtn.count()) {
    await priorityBtn.click()
    await page.waitForTimeout(200)
    await snap(page, 'priority-menu-opaque')
    await page.keyboard.press('Escape')
  }

  await page.evaluate(() => window.__graphiteUiTest?.openCommandPalette())
  await page.waitForTimeout(300)
  await snap(page, 'command-palette')
  await page.keyboard.press('Escape')

  const card = page.getByRole('button').filter({ hasText: 'Ship quarterly' }).first()
  if (await card.count()) {
    await card.hover()
    await page.waitForTimeout(250)
    await snap(page, 'task-hover-play-icon')

    await card.click()
    await page.waitForTimeout(350)
    await snap(page, 'task-editor-modal')

    const menuBtn = page.getByRole('button', { name: 'Task menu' }).first()
    if (await menuBtn.count()) {
      await menuBtn.click()
      await page.waitForTimeout(200)
      await snap(page, 'task-menu-work-study')
      await page.keyboard.press('Escape')
    }
  }

  await page.evaluate(() => {
    const t = window.__graphiteUiTest
    const first = document.querySelector('[aria-label="Load in focus timer"]')?.closest('[role="button"]')
    const id = first?.getAttribute('data-task-id')
    if (t && id) {
      t.setFocusMode?.(false)
    }
  })

  const focusBtn = page.getByRole('button', { name: 'Load in focus timer' }).first()
  if (await focusBtn.count()) {
    await focusBtn.click({ force: true })
    await page.waitForTimeout(400)
    await snap(page, 'task-focus-highlight')
  }

  await page.evaluate(() => window.__graphiteUiTest?.setFocusMode(true, 'seed-1'))
  await page.waitForTimeout(450)
  await snap(page, 'focus-mode-esc-hint')
  await page.keyboard.press('Escape')
  await page.waitForTimeout(200)

  const upcoming = page.getByRole('button', { name: /Upcoming/i }).first()
  if (await upcoming.count()) {
    await upcoming.click()
    await page.waitForTimeout(350)
    await snap(page, 'list-transition-upcoming')
  }

  await browser.close()
  console.log('Screenshots written to', OUT, 'prefix pr16-')
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})