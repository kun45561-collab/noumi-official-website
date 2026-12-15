import { test, expect } from '@playwright/test'

test.describe('Frontend', () => {
  test('can go on homepage', async ({ page }) => {
    await page.goto('http://localhost:3000')

    await expect(page).toHaveTitle('Noumi | Trustworthy AI for Presales & Solution Consultants')

    const heading = page.locator('h1').first()

    await expect(heading).toContainText(
      /From complex requirements to\s*Deliverables you can trust\./,
    )
  })
})
