import { test, expect } from '@playwright/test'

test.describe('Frontend', () => {
  test('homepage title, search description and social previews match the hero', async ({
    page,
    baseURL,
  }) => {
    await page.goto(baseURL ?? 'http://localhost:3000', { waitUntil: 'domcontentloaded' })

    const title = 'Noumi.ai | Specialized AI for Professional Work'
    const description =
      'Noumi brings expert execution and guidance to your work. Analyze requirements, verify information, and deliver professional proposals, quotes and more.'
    await expect(page).toHaveTitle(title)
    await expect(page.locator('head title')).toHaveCount(1)
    for (const [attribute, value] of [
      ['name="description"', description],
      ['property="og:title"', title],
      ['property="og:description"', description],
      ['name="twitter:title"', title],
      ['name="twitter:description"', description],
    ]) {
      await expect(page.locator(`head meta[${attribute}]`)).toHaveAttribute('content', value)
    }

    for (const attribute of ['property="og:image"', 'name="twitter:image"']) {
      await expect(page.locator(`head meta[${attribute}]`)).toHaveAttribute(
        'content',
        /\/assets\/social\/og-cover\.webp\?v=project-2$/,
      )
    }

    const heading = page.locator('h1')
    await expect(heading).toHaveCount(1)
    await expect(heading).toBeVisible()
    await expect(heading).toHaveText('From complex requirements to Trustworthy deliverables')
    await expect(page.locator('.home-intro h2')).toHaveText(
      'The specialized AI workspace for your project',
    )
  })
})
