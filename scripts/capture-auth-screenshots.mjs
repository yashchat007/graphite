import { chromium } from 'playwright'

const PROD = process.env.AUTH_BASE_URL ?? 'https://graphite-vert-rho.vercel.app'
const OUT = '/opt/cursor/artifacts'

async function snap(page, name) {
  await page.screenshot({ path: `${OUT}/${name}.png`, fullPage: true })
}

async function clerkCardCount(page) {
  return page.locator('.cl-card:visible').count()
}

async function main() {
  const browser = await chromium.launch()
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } })

  await page.goto(`${PROD}/#/sign-in`, { waitUntil: 'networkidle', timeout: 120000 })
  await page.waitForTimeout(5000)
  const signInCards = await clerkCardCount(page)
  const signInTitles = await page.locator('.cl-headerTitle:visible').allTextContents()
  console.log('sign-in visible cards:', signInCards, 'titles:', signInTitles)
  await snap(page, 'auth-sign-in-only')

  await page.goto(`${PROD}/#/sign-up`, { waitUntil: 'networkidle', timeout: 120000 })
  await page.waitForTimeout(5000)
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