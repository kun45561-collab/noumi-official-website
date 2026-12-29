import { expect, test } from '@playwright/test'

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    if (window !== window.top) return
    localStorage.setItem('noumi-cookie-consent', JSON.stringify({ version: 3, analytics: false }))
  })
})

test('the workspace accepts the first input while the rest of the page hydrates', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  let release!: () => void
  const waiting = new Promise<void>((resolve) => {
    release = resolve
  })
  // Hold the frontend page module so the independent workspace must work
  // even while React is waiting to attach its own event handlers.
  await page.route(
    /\/_next\/static\/chunks\/app\/(?:\(|%28)frontend(?:\)|%29)\/page[^/]*\.js/,
    async (route) => {
      await waiting
      await route.continue()
    },
  )
  const workspace = page.locator('#workspace')
  try {
    await page.goto('/', { waitUntil: 'commit' })
    await expect(page.locator('#tab-requirements')).toBeEnabled()
    await page.locator('#tab-requirements').press('ArrowRight')
    await expect(workspace).toHaveAttribute('data-story', 'proposals')
    await page.locator('#tab-requirements').click()
    await expect(workspace).toHaveAttribute('data-story', 'requirements')
    const previews = page.locator('#showPreviews')
    await previews.click()
    await expect(previews).toHaveAttribute('aria-pressed', 'true')
    await page.locator('#expand').click()
    await expect(page.locator('#reader')).toBeVisible()
    await page.locator('#quit').click()
    await expect(page.locator('#reader')).toBeHidden()
    await page.setViewportSize({ width: 390, height: 844 })
    await page.locator('.stage-step[data-step="1"]').click()
    await expect(workspace).toHaveAttribute('data-story', 'proposals')
    await page.locator('#inspectAreas [data-pane="agent"]').click()
    await expect(page.locator('#projectView[open]')).toHaveAttribute('data-pane', 'agent')
  } finally {
    release()
  }
  await page.waitForLoadState('load')
  await expect(workspace).toHaveAttribute('data-story', 'proposals')
  await page.locator('#closeProject').click()
  await expect(page.locator('#projectView')).toBeHidden()
})

test('the deliverables rail opens the selected file, with page and keyboard navigation', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  const readerRequests: string[] = []
  page.on('request', (request) => {
    if (new URL(request.url()).pathname.endsWith('/gallery/gallery.js')) {
      readerRequests.push(request.url())
    }
  })
  await page.goto('/', { waitUntil: 'domcontentloaded' })
  const rail = page.getByRole('region', { name: 'Project deliverables' })
  await rail.scrollIntoViewIfNeeded()
  // The offscreen copies that make the rail loop must not duplicate keyboard targets.
  const previews = rail.getByRole('button', { name: /^Preview / })
  await expect(previews).toHaveCount(10)
  const open = rail.getByRole('button', { name: 'Preview CRM requirements and target workflow' })
  await expect(open).toBeEnabled()
  await open.focus()
  await expect(open).toBeInViewport()
  await expect
    .poll(() => open.locator('img').evaluate((img: HTMLImageElement) => img.naturalWidth))
    .toBeGreaterThan(0)
  expect(readerRequests).toHaveLength(0)
  await open.press('Enter')
  const dialog = page.locator('#deliverables').getByRole('dialog')
  await expect(dialog).toHaveAccessibleName('Business requirements.pdf')
  expect(readerRequests).toHaveLength(1)
  await expect(dialog.getByRole('button', { name: 'Close preview' })).toBeFocused()
  await expect(dialog.getByRole('button', { name: 'Page 7' })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  await dialog.getByRole('button', { name: 'Page 11' }).click()
  const sheet = dialog.getByRole('img', { name: /Page 11\.$/ })
  await expect(sheet).toHaveAttribute('src', /crm-page-11\.webp/)
  await expect
    .poll(() => sheet.evaluate((img: HTMLImageElement) => img.naturalWidth))
    .toBeGreaterThan(0)
  await expect(dialog.getByRole('link', { name: 'Open PDF' })).toHaveAttribute(
    'href',
    /crm-requirements\.pdf#page=11$/,
  )
  // The selected page control disappears when the next file has only one sheet.
  await page.keyboard.press('ArrowRight')
  await expect(dialog).toHaveAccessibleName('RFP matrix.xlsx')
  await expect(dialog.getByRole('button', { name: 'Close preview' })).toBeFocused()
  await page.keyboard.press('Home')
  await expect(dialog).toHaveAccessibleName('Business requirements.pdf')
  await page.keyboard.press('Escape')
  await expect(dialog).not.toBeVisible()
  await expect(open).toBeFocused()
  await expect(page.locator('body')).not.toHaveCSS('overflow', 'hidden')
})

for (const width of [390, 768, 1440]) {
  test(`shared chrome including use-case detail at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 })
    for (const route of ['/', '/features', '/use-cases/solutions-engineer', '/about', '/pricing']) {
      await page.goto(route, { waitUntil: 'domcontentloaded' })
      await expect(page.locator('header.site-header--home')).toHaveCount(1)
      await expect(page.locator('header.site-header--use-case')).toHaveCount(0)
      await expect(page.locator('header.site-header--home .brand__wordmark')).toHaveText('Noumi.ai')
      await expect(page.locator('#footer')).toHaveCount(1)
      await expect(page.locator('#footer')).toHaveCSS(
        'background-color',
        route === '/' ? 'rgb(16, 16, 21)' : 'rgb(20, 20, 19)',
      )
      await expect(page.locator('#footer .footer-heading')).toHaveText([
        'Product',
        'Compare',
        'Resources',
        'Company',
      ])
      if (route.includes('/use-cases/') && width > 900) {
        const primary = page.getByRole('navigation', { name: 'Primary', exact: true })
        await expect(primary.getByRole('link', { name: 'Use Cases', exact: true })).toHaveAttribute(
          'aria-current',
          'location',
        )
        // The menu follows the final location, including redirects from legacy URLs.
        // The canonical redirect itself is covered by worker-redirect.int.spec.ts.
        await expect(primary.locator('a[aria-current="page"]')).toHaveAttribute(
          'href',
          new URL(page.url()).pathname,
        )
      }
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
        route,
      ).toBeLessThanOrEqual(width)
    }
  })
}

test('G2 reviews remain navigable at a narrow viewport without runtime errors', async ({
  page,
}) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  await page.setViewportSize({ width: 390, height: 900 })
  await page.goto('/#reviews')
  const rail = page.locator('#review-rail')
  await expect(rail.locator('a')).toHaveCount(4)
  await expect(rail).toHaveAttribute('data-loop', '')
  await rail.focus()
  await page.keyboard.press('End')
  await expect(rail).toHaveAttribute('data-first', '3')
  await expect(page.getByRole('button', { name: 'Next review', exact: true })).toBeEnabled()
  await page.keyboard.press('ArrowRight')
  await expect(rail).toHaveAttribute('data-first', '0')
  await page.keyboard.press('ArrowLeft')
  await expect(rail).toHaveAttribute('data-first', '3')
  await expect(page.getByRole('button', { name: 'Previous review', exact: true })).toBeEnabled()
  await page.keyboard.press('Home')
  await expect(rail).toHaveAttribute('data-first', '0')
  await expect(rail).toBeFocused()
  expect(errors).toEqual([])
})

test('the diagram fits every lane and pans horizontally only', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.setViewportSize({ width: 1455, height: 731 })
  await page.goto('/#diagrams')
  const preview = page.locator('#preview[data-layout="flow"]')
  const area = preview.locator('.viewport')
  const image = area.locator('.paper img')
  const map = preview.locator('.minimap')
  const left = () => area.evaluate((node) => node.scrollLeft)

  const checkFit = async () => {
    await expect.poll(() => area.evaluate((node) => node.scrollHeight - node.clientHeight)).toBe(0)
    const frame = (await area.boundingBox())!
    const chart = (await image.boundingBox())!
    expect(Math.abs(chart.y - frame.y)).toBeLessThan(1)
    expect(
      Math.abs(chart.height - (await area.evaluate((node) => node.clientHeight))),
    ).toBeLessThan(1)
    expect(chart.width).toBeGreaterThan(frame.width)
    expect(await area.evaluate((node) => node.scrollTop)).toBe(0)
  }
  const checkStart = async () => {
    await image.evaluate((img: HTMLImageElement) => img.decode())
    await expect(map.locator('i')).toHaveCSS('left', '0px')
    expect(await left()).toBe(0)
    await expect(preview.locator('.back')).toBeDisabled()
    await expect(preview.locator('.forth')).toBeEnabled()
    await checkFit()
  }
  await checkStart()
  await area.scrollIntoViewIfNeeded()
  const { x, y } = (await area.boundingBox())!
  await page.mouse.move(x + 200, y + 50)
  await page.mouse.down()
  await page.mouse.move(x + 200, y + 140, { steps: 4 })
  expect(await left()).toBe(0)
  await checkFit()
  await page.mouse.move(x + 80, y + 90, { steps: 4 })
  await page.mouse.up()
  expect(await left()).toBeGreaterThan(0)
  await checkFit()

  await map.click({ position: { x: (await map.boundingBox())!.width - 4, y: 8 } })
  await expect(preview.locator('.forth')).toBeDisabled()
  await checkFit()
  await page.reload()
  await checkStart()
  await page.locator('#tab-proposals').click()
  await expect(page.locator('#workspace')).toHaveAttribute('data-story', 'proposals')
  await page.locator('#tab-diagrams').click()
  await checkStart()
  await preview.getByRole('button', { name: 'Full diagram' }).click()
  expect(await area.evaluate((node) => node.scrollWidth - node.clientWidth)).toBe(0)
  await preview.getByRole('button', { name: 'Fit height' }).click()
  await checkStart()
  await page.setViewportSize({ width: 1120, height: 870 })
  await checkFit()
})

test('selected document pages keep source numbering and open the complete file', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.setViewportSize({ width: 1455, height: 731 })
  await page.goto('/#requirements')
  const area = page.locator('#preview .viewport')
  const counter = page.locator('#inlineTools .page-value')
  const input = page.locator('#big .pdf-bottom input')
  const paper = area.locator('.paper')

  for (const { key, picks, total } of [
    { key: 'requirements', picks: [7, 11, 14], total: 14 },
    { key: 'proposals', picks: [16, 19], total: 23 },
  ]) {
    await page.locator('#tab-' + key).click()
    await expect(paper).toHaveCount(picks.length)
    await expect(counter).toHaveText('Page ' + picks[0] + ' of ' + total)
    if (key === 'requirements') {
      await expect(paper.last().locator('img')).not.toHaveAttribute('src')
    }
    if (key === 'proposals') {
      await page.locator('#preview .network-figure').click()
      const edition = page.locator('#big .page-edition')
      const diagram = page.locator('#big .pdf-sheet img')
      await expect(diagram).toHaveAttribute('src', /proposal16\.webp/)
      await expect(input).toHaveValue('16')
      await expect(input).toHaveAttribute('max', '23')
      await expect(edition).toHaveText('Original')
      await edition.click()
      await expect(page.locator('#big .pdf-sheet canvas')).toBeVisible()
      await expect(edition).toHaveText('Diagram')
      await edition.click()
      await expect(diagram).toBeVisible()
      await page.locator('#big .pdf-bottom button').nth(1).click()
      await expect(input).toHaveValue('17')
      await expect(edition).toBeHidden()
      await expect(page.locator('#big .pdf-sheet canvas')).toBeVisible()
      await page.locator('#quit').click()
    }
    for (const [index, n] of picks.entries()) {
      await paper.nth(index).evaluate((el) => {
        el.closest('.viewport')!.scrollTop = (el as HTMLElement).offsetTop
      })
      await expect(counter).toHaveText('Page ' + n + ' of ' + total)
      if (key === 'requirements') {
        await expect
          .poll(() =>
            paper
              .nth(index)
              .locator('img')
              .evaluate((img: HTMLImageElement) => img.naturalWidth),
          )
          .toBeGreaterThan(0)
      }
      await expect(area.locator('.preview-caption').nth(index)).toContainText('Page ' + n + ' · ')
    }
    await counter.click()
    await expect(input).toHaveValue(String(picks.at(-1)))
    await expect(input).toHaveAttribute('max', String(total))
    await expect(page.locator('#big .pdf-sheet canvas')).toBeVisible()
    await input.fill('1')
    await input.press('Enter')
    await expect(input).toHaveValue('1')
    await expect(page.locator('#big .pdf-sheet')).toHaveAttribute('aria-busy', 'false')
    await page.locator('#quit').click()
    await page.locator('#thread .reply-source').click()
    await expect(counter).toHaveText('Page ' + (key === 'requirements' ? 7 : 19) + ' of ' + total)
  }
})

const projectExamples = [
  { key: 'requirements', minutes: 4, source: 'brd' },
  { key: 'proposals', minutes: 3, source: 'proposal' },
  { key: 'diagrams', minutes: 2, source: 'decisionTable' },
  { key: 'slides', minutes: 4, source: 'workload' },
  { key: 'matrix', minutes: 3, source: 'matrix' },
  { key: 'roi', minutes: 2, source: 'model' },
  { key: 'prototypes', minutes: 5, source: 'status' },
]

for (const width of [1455, 390]) {
  test(`all seven examples show the duration before the reply and open its source at ${width}px`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.setViewportSize({ width, height: 844 })
    await page.goto('/')
    const tabs = page.getByRole('tablist', { name: 'Select a project or deliverable' })
    await expect(tabs.getByRole('tab')).toHaveCount(projectExamples.length)
    await page.locator('#workspaceStage').scrollIntoViewIfNeeded()
    const thread = page.locator('#thread')
    const preview = page.locator('#preview')
    for (const { key, minutes, source } of projectExamples) {
      await test.step(key, async () => {
        const tab = tabs.locator('#tab-' + key)
        await tab.click()
        await expect(tab).toHaveAttribute('aria-selected', 'true')
        await expect(page.locator('#workspace')).toHaveAttribute('data-story', key)
        if (width === 390) {
          await page.getByRole('button', { name: /^Read the conversation about / }).click()
        }
        const runtime = thread.locator('time.reply-duration')
        const summary = thread.locator('.conclusion')
        await expect(runtime).toHaveText(`Completed in ${minutes} min`)
        await expect(runtime).toHaveAttribute('datetime', `PT${minutes}M`)
        await expect(thread.locator('.process summary')).toHaveText('Steps & sources')
        await expect(summary).toBeVisible()
        await expect(thread.locator('.reply')).not.toContainText(/\bI\b/)
        await expect(thread.locator('.suggestion')).toHaveCount(2)

        const sent = (await thread.locator('.question-tools time').boundingBox())!
        const duration = (await runtime.boundingBox())!
        const answer = (await summary.boundingBox())!
        expect(duration.y).toBeGreaterThanOrEqual(sent.y + sent.height - 1)
        expect(duration.y + duration.height).toBeLessThanOrEqual(answer.y + 1)
        expect(Math.abs(duration.x - answer.x)).toBeLessThan(1)
        await expect(runtime).toBeVisible()
        const panel = (await thread.boundingBox())!
        expect(duration.y).toBeGreaterThanOrEqual(panel.y - 1)
        expect(duration.y + duration.height).toBeLessThanOrEqual(panel.y + panel.height + 1)

        const link = thread.locator('.reply-source')
        await link.click()
        await expect(link).toHaveAttribute('aria-current', 'true')
        await expect(page.locator('#docTab .is-active')).toHaveAttribute('data-open-doc', source)
        await expect(preview.locator('.viewport')).toBeVisible()
        if (['decisionTable', 'model', 'status'].includes(source)) {
          // The preview sits beneath the workspace or dialog h2.
          await expect.soft(preview.getByRole('heading').first()).toHaveJSProperty('tagName', 'H3')
        }
        if (width === 390) await page.locator('#closeProject').click()
      })
    }
  })
}

test('presentation preview respects slide numbers and expands to all slides', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.setViewportSize({ width: 1455, height: 731 })
  await page.goto('/#slides')
  await page.locator('#tab-slides').click()
  const control = page.locator('#inlineTools .deck-controls')
  await expect(page.locator('#preview .deck-sheet')).toHaveCount(4)
  await expect(control.locator('span')).toHaveText('3 / 10')
  await control.locator('[data-local=next-slide]').click()
  await expect(control.locator('span')).toHaveText('4 / 10')
  await page.locator('#preview .viewport').press('ArrowRight')
  await expect(control.locator('span')).toHaveText('8 / 10')
  await page.locator('#expand').click()
  await expect(page.locator('#big .deck-sheet')).toHaveCount(10)
  await expect(page.locator('#readingTools .deck-controls span')).toHaveText('8 / 10')
})
