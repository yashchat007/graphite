import { chromium } from 'playwright'

const RAW_BASE = process.env.AUTH_BASE_URL ?? 'https://graphite-vert-rho.vercel.app'
const OUT = '/opt/cursor/artifacts'

function appOrigin() {
  const u = new URL(RAW_BASE)
  return u.origin
}

async function snap(page, name) {
  await page.screenshot({ path: `${OUT}/${name}.png`, fullPage: true })
}

async function clerkCardCount(page) {
  return page.locator('.cl-card:visible').count()
}

async function main() {
  const browser = await chromium.launch()
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } })

  const origin = appOrigin()
  await page.goto(`${origin}/#/sign-in`, { waitUntil: 'domcontentloaded', timeout: 120000 })
  await page.locator('.cl-card').first().waitFor({ state: 'visible', timeout: 90000 }).catch(() => {})
  await page.waitForTimeout(1500)
  const signInCards = await clerkCardCount(page)
  const signInTitles = await page.locator('.cl-headerTitle:visible').allTextContents()
  console.log('sign-in visible cards:', signInCards, 'titles:', signInTitles)
  await snap(page, 'auth-sign-in-only')

  await page.goto(`${origin}/#/sign-up`, { waitUntil: 'domcontentloaded', timeout: 120000 })
  await page.locator('.cl-card').first().waitFor({ state: 'visible', timeout: 90000 }).catch(() => {})
  await page.waitForTimeout(1500)
  const signUpCards = await clerkCardCount(page)
  const signUpTitles = await page.locator('.cl-headerTitle:visible').allTextContents()
  console.log('sign-up visible cards:', signUpCards, 'titles:', signUpTitles)
  await snap(page, 'auth-sign-up-only')

  await browser.close()
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})