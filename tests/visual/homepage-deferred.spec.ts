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
      Array.from(document.querySelectorAll<HTMLImageElement>(selector)).flatMap((img) => {
        const sources = Array.from(img.closest('picture')?.querySelectorAll('source') ?? [])
        return [
          img.src,
          ...[img, ...sources].flatMap((source) =>
            source.srcset
              .split(',')
              .filter(Boolean)
              .map((candidate) => new URL(candidate.trim().split(' ')[0], document.baseURI).href),
          ),
        ]
      })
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

test.describe('desktop cover recovery', () => {
  test.use({ viewport: { width: 1470, height: 732 }, deviceScaleFactor: 2, isMobile: false })

  test('the workspace and poster recover without downloading video', async ({ page }) => {
    let failedPage = false
    let failedCover = false
    const videos: string[] = []
    page.on('request', (request) => {
      if (request.url().endsWith('.mp4')) videos.push(request.url())
    })
    await page.route('**/crm-page-7-1280.webp', (route) => {
      failedPage = true
      return route.abort()
    })
    await page.route('**/responsive/*.avif', (route) => {
      failedCover = true
      return route.abort()
    })
    await page.goto('/')
    const document = page.locator('#workspaceStage #preview .paper img').first()
    await expectImage(document)
    expect(await document.evaluate((img: HTMLImageElement) => img.currentSrc)).toMatch(
      /crm-page-7\.webp$/,
    )
    const poster = page.locator('.lazy-film__poster').first()
    await poster.scrollIntoViewIfNeeded()
    await expectImage(poster)
    const selected = await poster.evaluate((img: HTMLImageElement) => img.currentSrc)
    expect(selected).toMatch(/\.webp$/)
    await expect
      .poll(() =>
        poster.evaluate((img) =>
          img.closest<HTMLElement>('.lazy-film')!.style.getPropertyValue('--film-reflection'),
        ),
      )
      .toContain(selected)
    expect(failedPage && failedCover).toBe(true)
    expect(videos).toEqual([])
  })
})

test('failed gallery and knowledge-base previews recover with the original documents', async ({
  page,
}) => {
  const failed = new Set<string>()
  await page.route(/\/preview-sizes\/(matrix|enterprise)-\d+\.avif$/, (route) => {
    failed.add(route.request().url().includes('matrix-') ? 'matrix' : 'enterprise')
    return route.abort()
  })
  await page.goto('/#deliverables')
  const matrix = page.getByRole('button', {
    name: 'Preview AsterVale RFP clauses and requirements',
  })
  await matrix.focus()
  const image = matrix.locator('img')
  await expectImage(image)
  expect(await image.evaluate((el: HTMLImageElement) => el.currentSrc)).toMatch(/rfp-matrix\.png$/)
  const preview = page.locator('.knowledge-proof')
  await preview.scrollIntoViewIfNeeded()
  const original = preview.frameLocator('iframe').locator('.pg-sheet img').first()
  await expectImage(original)
  expect(await original.evaluate((el: HTMLImageElement) => el.currentSrc)).toMatch(
    /enterprise-slide\.png$/,
  )
  expect(failed).toEqual(new Set(['matrix', 'enterprise']))
})

test('each template shows one compact button around its title and arrow', async ({ page }) => {
  await page.goto('/#templates')
  const wall = page.locator('#templates')
  const caption = wall.locator(':scope > span[aria-hidden="true"]')
  const links = wall.locator('a[data-title]')
  await expect(links).toHaveCount(22)
  await wall.getByRole('link', { name: 'Explore the Free Library' }).focus()
  for (const link of await links.all()) {
    await page.keyboard.press('Tab')
    await expect(link).toBeFocused()
    await expect(caption).toHaveText((await link.getAttribute('data-title'))!)
    const label = (await caption.locator('span').boundingBox())!
    const arrow = (await caption.locator('svg').boundingBox())!
    const button = (await caption.boundingBox())!
    const card = (await link.boundingBox())!
    expect(button.width).toBeLessThanOrEqual(card.width - 20)
    expect(button.width - label.width - arrow.width).toBeLessThan(30)
    expect(button.height).toBeLessThanOrEqual(46)
    expect(arrow.x - label.x - label.width).toBeGreaterThanOrEqual(0)
    expect(arrow.x - label.x - label.width).toBeLessThan(10)
    await expect(caption).toHaveCSS('border-width', '0px')
    await expect(caption).toHaveCSS('outline-style', 'none')
  }
})

test('the budget sheet covers the full tile even if its responsive preview fails', async ({
  page,
}) => {
  const sheet = page.getByRole('link', { name: 'Cloud budget and cash flow (XLSX)' })
  const image = sheet.locator('img')
  let failed = false
  await page.route(/cloud-budget-transition-model\/cover-\d+\.webp$/, (route) => {
    failed = true
    return route.abort()
  })
  await page.goto('/#templates')
  await sheet.scrollIntoViewIfNeeded()
  await expectImage(image)
  expect(failed).toBe(true)
  await expect(image).not.toHaveAttribute('srcset')
  const tile = (await sheet.boundingBox())!
  const print = (await image.boundingBox())!
  expect(print.x).toBeLessThanOrEqual(tile.x)
  expect(print.x + print.width).toBeGreaterThanOrEqual(tile.x + tile.width)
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
