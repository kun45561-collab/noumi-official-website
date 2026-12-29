import { expect, test, type Locator } from '@playwright/test'

test.use({
  viewport: { width: 390, height: 844 },
  isMobile: true,
  hasTouch: true,
  contextOptions: { reducedMotion: 'reduce' },
})

async function expectImage(image: Locator) {
  await expect(image).toBeVisible()
  await expect
    .poll(() => image.evaluate((img: HTMLImageElement) => img.naturalWidth))
    .toBeGreaterThan(0)
}

test('a cold phone loads the hero first and opens the deferred examples on demand', async ({
  page,
}) => {
  await page.addInitScript(() => {
    if (window === window.top) {
      localStorage.setItem('noumi-cookie-consent', JSON.stringify({ version: 3, analytics: false }))
    }
  })
  const requested = new Set<string>()
  page.on('request', (request) => requested.add(request.url()))
  await page.goto('/')
  await expectImage(page.locator('#workspaceStage #preview .paper img').first())
  const rail = page.getByRole('region', { name: 'Project deliverables' })
  const matrix = rail.getByRole('button', {
    name: 'Preview AsterVale RFP clauses and requirements',
  })
  await expect(matrix).toBeEnabled()
  await expect(rail).not.toBeInViewport()

  // Some previews also appear in the hero. Resolve the actual URLs from the page
  // so new asset formats, cache hashes and server speed do not affect the check.
  const deferred = await page.evaluate(() => {
    const urls = (selector: string) =>
      Array.from(document.querySelectorAll<HTMLImageElement>(selector), (img) => img.src)
    const hero = new Set(urls('.headlands-hero img'))
    return urls('#deliverables button img, .org-item img, #templates img').filter(
      (url) => !hero.has(url),
    )
  })
  expect(deferred.length).toBeGreaterThan(0)
  expect([...requested].filter((url) => deferred.includes(url))).toEqual([])
  expect(
    [...requested].filter((url) => /\/compare-pages\/|proposal-memory\.html|\.mp4\b/.test(url)),
  ).toEqual([])

  await matrix.focus()
  await expect(matrix).toBeInViewport()
  await expectImage(matrix.locator('img'))
  // Reduced motion skips straight to the sorted folders. Pause on the original
  // files to verify the actual thumbnails without racing a running animation.
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  const drive = page.locator('[aria-labelledby="cloud-drive-title"]')
  await drive.getByRole('button', { name: 'Automatic file organization' }).press('Enter')
  await expect(drive).toHaveAttribute('data-drive-paused', '')
  await drive.scrollIntoViewIfNeeded()
  await expectImage(drive.locator('.org-item img').first())

  const knowledge = page.locator('[aria-labelledby="knowledge-base-title"]')
  await knowledge.getByRole('button', { name: 'Open interactive document examples' }).press('Enter')
  const reader = knowledge.getByRole('dialog', { name: 'Document examples' })
  await expect(reader.frameLocator('iframe').locator('.pg-workbench')).toBeVisible()
  await reader.getByRole('button', { name: 'Close' }).click()
  await expect(reader).toBeHidden()
})

test('existing use-case links reach the file gallery below the sticky header', async ({ page }) => {
  await page.goto('/#use-cases')
  const title = page.locator('#deliverables-heading')
  await expect(title).toBeInViewport({ ratio: 1 })
  await expect
    .poll(async () => (await title.boundingBox())!.y)
    .toBeGreaterThanOrEqual((await page.locator('header.site-header--home').boundingBox())!.height)
  const rail = page.getByRole('region', { name: 'Project deliverables' })
  await expect(rail).toBeInViewport()
  const deck = rail.getByRole('button', { name: /^Preview Proposal preparation/ })
  await expectImage(deck.locator('img'))
})

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false })

  test('the static rail still shows the real files with their alternative text', async ({
    page,
  }) => {
    await page.goto('/#deliverables', { waitUntil: 'domcontentloaded' })
    const rail = page.getByRole('region', { name: 'Project deliverables' })
    await expect(rail.getByRole('button', { name: /^Preview / })).toHaveCount(10)
    const image = rail.getByAltText('Pilot costs and projected benefits').first()
    await expect(image).toBeInViewport()
    await expectImage(image)
  })
})
