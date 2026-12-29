import { expect, test } from '@playwright/test'

test('the hero loads a real document page without starting the intro video', async ({ page }) => {
  await page.goto('/')
  const image = page.locator('#workspaceStage #preview .paper img').first()
  await expect(image).toHaveAttribute('src', /crm-page-7\.webp/)
  await expect(image).toBeVisible()
  await expect
    .poll(() => image.evaluate((element: HTMLImageElement) => element.naturalWidth))
    .toBeGreaterThan(0)
  await expect(page.locator('.headlands-hero video')).toHaveCount(0)
  await expect(page.locator('main video')).toHaveJSProperty('paused', true)
})

test('client navigation restores the interactive workspace and shared chrome', async ({ page }) => {
  await page.goto('/')
  await page.locator('.site-nav__about').click()
  await expect(page).toHaveURL(/\/about$/)
  await page.locator('.site-header .brand').click()
  await expect(page).toHaveURL(/\/$/)
  await expect(page.locator('.headlands-hero h1')).toBeVisible()
  await expect(page.locator('#final-cta h2')).toBeVisible()
  await expect(page.locator('.site-nav__about .prototype-button-content')).toHaveCount(0)
  await page.locator('.headlands-hero').getByRole('tab', { name: 'Proposals' }).click()
  await expect(page.locator('#workspaceStage .reply-duration')).toHaveText('Completed in 3 min')
})

test('reduced motion and disabled JavaScript never hide homepage content', async ({
  browser,
  baseURL,
}) => {
  for (const options of [{ reducedMotion: 'reduce' as const }, { javaScriptEnabled: false }]) {
    const context = await browser.newContext(options)
    try {
      const page = await context.newPage()
      await page.goto(baseURL!, { waitUntil: 'domcontentloaded' })
      for (const selector of ['.headlands-hero h1', '#deliverables h2', '#final-cta h2']) {
        await expect(page.locator(selector)).toBeVisible()
        await expect(page.locator(selector)).toHaveCSS('opacity', '1')
        await expect(page.locator(selector)).toHaveCSS('transform', 'none')
      }
      if ('javaScriptEnabled' in options) {
        const preview = page.getByRole('button', {
          name: 'Preview CRM requirements and target workflow',
        })
        await expect(preview).toBeDisabled()
      }
      await expect(page.locator('#workspaceStage #preview .paper img').first()).toHaveAttribute(
        'src',
        /crm-page-7\.webp/,
      )
      await expect(page.locator('#workspaceStage .reply-duration')).toHaveText('Completed in 4 min')
    } finally {
      await context.close()
    }
  }
})
