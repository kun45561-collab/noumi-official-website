import { expect, test } from '@playwright/test'

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    if (window !== window.top) return
    localStorage.setItem('noumi-cookie-consent', JSON.stringify({ version: 3, analytics: false }))
  })
})

test('the homepage opens below the shared header and leads into the project workspace', async ({
  page,
}) => {
  await page.goto('/')
  await expect(page).toHaveTitle('Noumi.ai | Specialized AI for Professional Work')
  await expect(page.locator('meta[name="description"]')).toHaveAttribute(
    'content',
    'Noumi brings expert execution and guidance to your work. Analyze requirements, verify information, and deliver professional proposals, quotes and more.',
  )
  await expect(page.locator('html')).toHaveAttribute('lang', 'en')
  await expect(page.locator('#nav .brand__wordmark')).toHaveText('Noumi.ai')
  await expect(page.locator('main')).toHaveCSS('background-color', 'rgb(250, 250, 250)')
  const title = page.locator('main h1')
  await expect(title).toHaveText('From complex requirements to Trustworthy deliverables')
  await expect(title).toBeInViewport({ ratio: 1 })
  const header = await page.locator('#nav').boundingBox()
  expect((await title.boundingBox())!.y).toBeGreaterThanOrEqual(header!.y + header!.height)
  await expect(page.locator('.home-intro h2')).toBeVisible()
  await expect(page.locator('.home-intro .headlands-cta')).toHaveAttribute('href', /\/auth/)
  await expect(page.locator('#workspace')).toHaveAttribute('data-story', 'requirements')
  await expect(page.locator('#tabs [role="tab"]')).toHaveCount(7)
  await expect(page.locator('#context, a[href="#context"]')).toHaveCount(0)
})

test('Features and the three detail pages retain the inner page palette and fonts', async ({
  page,
}) => {
  const paper = 'rgb(250, 249, 246)'
  await page.goto('/features')
  await expect(page.locator('main.fl-page')).toHaveCSS('background-color', paper)
  await expect(page.locator('#final-cta')).toHaveCSS('background-color', paper)
  await expect(page.locator('main .fl-aura')).toHaveCount(0)
  for (const section of await page.locator('main .sec').all()) {
    await expect(section).toHaveCSS('background-color', paper)
  }
  const heading = '"Noto Serif SC", Georgia, serif'
  const body = await page
    .locator('.site-nav a')
    .first()
    .evaluate((el) => getComputedStyle(el).fontFamily)
  for (const slug of ['autonomous-execution', 'persistent-memory', 'self-evolving-skills']) {
    const response = await page.goto('/features/' + slug)
    expect(response?.status(), slug).toBe(200)
    await expect(page.locator('main :is(.ae-hero, .pm-hero)')).toHaveCSS('background-color', paper)
    await expect(page.locator('#final-cta')).toHaveCSS('background-color', paper)
    await expect(page.locator('main .fl-aura, main .cta-band')).toHaveCount(0)
    for (const section of await page.locator('main .sec').all()) {
      await expect(section).toHaveCSS('background-color', paper)
    }
    await expect(page.locator('main .feature-action a')).toHaveText('Try Noumi Free')
    await expect(page.locator('#final-cta a')).toHaveText('Try Noumi Free')
    await expect(page.locator('main h1')).toHaveCSS('font-family', heading)
    await expect(page.locator('main h1 em')).toHaveCSS('font-style', 'normal')
    await expect(page.locator('.site-nav a').first()).toHaveCSS('font-family', body)
    await expect(page.locator('main .faq-q').first()).toHaveCSS('font-family', body)
    const families = await page
      .locator('main *')
      .evaluateAll((nodes) =>
        Array.from(
          new Set(
            nodes
              .filter(
                (el) =>
                  !el.matches('style, script, noscript') &&
                  Array.from(el.childNodes).some(
                    (child) => child.nodeType === Node.TEXT_NODE && child.textContent?.trim(),
                  ),
              )
              .map((el) => getComputedStyle(el).fontFamily),
          ),
        ),
      )
    expect(families.sort()).toEqual([body, heading].sort())
  }
})

test('the intro film uses a centered glass control and leaves space before deliverables', async ({
  page,
}) => {
  await page.goto('/')
  const film = page.locator('#intro-video .lazy-film')
  await film.scrollIntoViewIfNeeded()
  const play = film.getByRole('button', { name: 'See how Noumi works' })
  await expect(play).toBeVisible()
  const glass = play.locator('.lazy-film__glass')
  await expect(glass).toHaveCSS('backdrop-filter', /blur/)
  await expect(glass).toHaveCSS('background-color', /rgba\(.+, 0\.\d+\)/)
  const frame = (await film.boundingBox())!
  const shell = (await page.locator('#intro-video .redesign-shell').boundingBox())!
  expect(frame.width / shell.width).toBeCloseTo(2 / 3, 2)
  expect(frame.x + frame.width / 2).toBeCloseTo(shell.x + shell.width / 2, 0)
  expect(
    (await page.locator('#deliverables').boundingBox())!.y - frame.y - frame.height,
  ).toBeGreaterThanOrEqual(60)
})

test('the three project cards use a single progress line per card and show the drive workflow', async ({
  page,
}) => {
  await page.goto('/')
  const stack = page.locator('#guidance .project-stack-card')
  await expect(stack).toHaveCount(3)
  for (const card of await stack.all()) {
    await expect(card.locator('.project-point-progress')).toHaveCSS('width', '3px')
    await expect(card.locator('.project-card-copy button:not(h4 button)')).toHaveCount(0)
  }
  const drive = stack.first()
  const points = drive.locator('h4 button')
  await expect(points).toHaveText([
    'Automatic file organization',
    'Version history and traceability',
    'Updates across related files',
  ])
  await drive.scrollIntoViewIfNeeded()
  const progress = drive.locator('.project-point-progress')
  await expect(progress).toHaveCSS('animation-play-state', 'running')
  // Finish each real animation without waiting for the full 42-second loop.
  const finishScene = () =>
    drive.locator('.cds-stage').evaluate((stage) => {
      for (const animation of stage.getAnimations({ subtree: true })) animation.finish()
    })
  await expect(drive.getByRole('img', { name: /^Noumi sorts 24 files/ })).toBeVisible()
  await expect(drive.locator('.org-item')).toHaveCount(24)
  await expect(drive.locator('.org-filed')).toHaveCSS('opacity', '0')
  await finishScene()
  await expect(drive.locator('.org-filed')).toHaveCSS('opacity', '1')
  await expect(drive.locator('.org-target')).toContainText('Contract_Review')
  await expect(
    drive.locator('.org-draft > span:last-child, .org-incoming > span:last-child'),
  ).toHaveText(['MSA_Redline_v1.docx', 'MSA_Redline_v2.docx'])
  await progress.evaluate((el) => el.getAnimations()[0].finish())
  await expect(points.nth(1)).toHaveAttribute('aria-expanded', 'true')
  await expect(drive.getByRole('img', { name: /^RFP Response, page 15/ })).toBeVisible()
  await expect(drive.locator('.trace-row-head b')).toHaveText([
    'v1.4',
    'v1.3',
    'v1.2',
    'v1.1',
    'v1.0',
  ])
  await expect(drive.locator('.trace-mail')).not.toBeInViewport()
  await finishScene()
  await expect(drive.locator('.trace-mail')).toBeInViewport()
  await expect(drive.locator('.trace-from b')).toHaveText('Leila Tan')
  await expect(drive.locator('.trace-mail mark')).toContainText('initial alert within 24 hours')
  // The previous accordion still moves the next button after the scene finishes.
  // A Playwright click retry would align it to the viewport bottom mid-transition.
  await drive.locator('.project-point-detail').evaluateAll(async (panels) => {
    await Promise.all(panels.flatMap((panel) => panel.getAnimations().map((a) => a.finished)))
  })
  await points.last().click()
  await expect(drive.getByRole('img', { name: /^Maya asks for 80 seats/ })).toBeVisible()
  await expect(drive.locator('.lk-hdr strong')).toHaveText([/\.xlsx$/, /\.docx$/, /\.pptx$/])
  await expect(drive.locator('.lk-check').first()).toHaveCSS('opacity', '0')
  const files = drive.locator('.lk-doc')
  await expect(files).toHaveCount(3)
  for (const file of await files.all()) {
    await expect(file.locator('.lk-new').first()).toHaveCSS('opacity', '0')
  }
  await finishScene()
  for (const file of await files.all()) {
    await expect(file).toBeInViewport({ ratio: 0.99 })
    await expect(file).toHaveCSS('opacity', '1')
    await expect(file.locator('.lk-new').first()).toHaveCSS('opacity', '1')
    await expect(file.locator('.lk-check')).toHaveCSS('opacity', '1')
  }
})

test('knowledge base copy wraps above the interactive preview on a small phone', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 830 })
  await page.goto('/')
  const card = page.locator('[aria-labelledby="knowledge-base-title"]')
  const open = card.getByRole('button', { name: 'Open interactive document examples' })
  await expect(open).toBeVisible()
  await card.scrollIntoViewIfNeeded()
  const copy = card.locator('.project-card-copy')
  const labels = copy.locator('h3, h4 button, [aria-hidden="false"] p')
  await expect(labels).toHaveCount(6)
  expect(
    await labels.evaluateAll((nodes) => nodes.every((el) => el.scrollWidth <= el.clientWidth)),
  ).toBe(true)
  const text = (await copy.boundingBox())!
  expect((await open.boundingBox())!.y).toBeGreaterThanOrEqual(text.y + text.height)
  await open.click()
  const dialog = card.getByRole('dialog', { name: 'Document examples' })
  await expect(dialog).toBeInViewport({ ratio: 1 })
  await dialog.getByRole('button', { name: 'Close' }).click()
  await expect(dialog).toBeHidden()
})

test('editing recipients pauses Memory and keeps the draft through replay and navigation', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/')
  const memory = page.locator('[aria-labelledby="memory-title"]')
  const progress = memory.locator('.project-point-progress')
  const draft = memory.frameLocator('iframe')
  const showDraft = () =>
    memory
      .locator('iframe')
      .evaluate((frame) => frame.scrollIntoView({ block: 'center', behavior: 'instant' }))
  await showDraft()
  await expect(progress).toHaveCSS('animation-play-state', 'running')
  await expect(draft.getByRole('button', { name: 'Add both' })).toBeVisible({ timeout: 10_000 })
  await draft.getByRole('button', { name: 'Remove Marcus Chen' }).press('Enter')
  await expect(memory).toHaveAttribute('data-editing', '')
  await expect(progress).toHaveCSS('animation-play-state', 'paused')
  await expect(draft.locator('section p')).toHaveCSS('font-size', '14px')
  await draft.getByRole('button', { name: 'Add Leila' }).press('Enter')
  await expect(draft.getByRole('status')).toContainText('Updated the email draft.')
  await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }))
  await expect(memory).not.toBeInViewport()
  await showDraft()
  await expect(memory).toHaveAttribute('data-playing', '')
  await expect(progress).toHaveCSS('animation-play-state', 'paused')
  await memory.locator('h4 button[aria-expanded=true]').press('Enter')
  await expect(memory).not.toHaveAttribute('data-editing', '')
  // On a small screen, focusing the heading can move the sticky draft below the fold.
  await showDraft()
  await expect(progress).toHaveCSS('animation-play-state', 'running')
  await progress.evaluate((el) => el.getAnimations()[0].finish())
  await expect(memory.locator('h4 button').nth(1)).toHaveAttribute('aria-expanded', 'true')
  await expect(draft.getByRole('status')).toBeVisible()
  await expect(draft.locator('#chips .chip:visible')).toHaveText([/Leila Tan$/])
})

test('the template wall precedes privacy and the four G2 reviews follow it', async ({ page }) => {
  await page.goto('/')
  const order = await page
    .locator('main :is(#templates, #security, #reviews, section#use-cases)')
    .evaluateAll((items) => items.map((item) => item.id))
  expect(order).toEqual(['templates', 'security', 'reviews'])
  await expect(
    page.getByRole('link', { name: 'Explore the Free Library', exact: true }),
  ).toHaveAttribute('href', '/resources')
  await page.locator('#templates').scrollIntoViewIfNeeded()
  const samples = page.locator('#templates a:has(img)')
  await expect(samples).toHaveCount(22)
  const covers = samples.locator('img')
  await expect
    .poll(() =>
      covers.evaluateAll((nodes) => {
        const visible = nodes.filter((node) => {
          const { left, right } = node.getBoundingClientRect()
          return left < innerWidth && right > 0
        })
        return (
          visible.length > 0 && visible.every((node) => (node as HTMLImageElement).naturalWidth > 0)
        )
      }),
    )
    .toBe(true)
  await expect(page.locator('#review-rail a')).toHaveCount(4)
})

for (const width of [390, 768, 1440]) {
  test(`public pages at ${width}px; no runtime errors or overflow`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 })
    const errors: string[] = []
    page.on('pageerror', (error) => errors.push(error.message))
    for (const route of [
      '/',
      '/features',
      '/use-cases',
      '/pricing',
      '/about',
      '/blog',
      '/contact',
      '/faqs',
      '/privacy',
      '/terms',
      '/links',
    ]) {
      const response = await page.goto(route)
      expect(response?.status(), route).toBe(200)
      if (route === '/terms' || route === '/privacy') {
        // The legal prototype uses tab labels, not an invented heading above the document.
        await expect(
          page.getByRole('tab', {
            name: route === '/privacy' ? 'Privacy' : 'Terms of Service',
            exact: true,
          }),
        ).toHaveAttribute('aria-selected', 'true')
      } else await expect(page.locator('h1').first()).toBeVisible()
      expect(await page.evaluate(() => document.documentElement.scrollWidth), route).toBe(width)
      if (route === '/') {
        const title = page.locator('.home-intro h1')
        expect(await title.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true)
      }
    }
    expect(errors).toEqual([])
  })
}

test('reduced motion leaves hero copy visible and still', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  await expect(page.locator('.home-intro')).toHaveCSS('opacity', '1')
  await expect(page.locator('.home-intro')).toHaveCSS('animation-name', 'none')
})

test('mobile menu closes on navigation and About copy has contrast', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 900 })
  await page.goto('/')
  await page.locator('.mobile-nav__summary').click()
  await expect(page.locator('.mobile-nav__toggle')).toBeChecked()
  await page
    .locator('.mobile-nav__panel')
    .getByRole('link', { name: 'About Us', exact: true })
    .click()
  await expect(page).toHaveURL(/\/about$/)
  await expect(page.locator('.mobile-nav__toggle')).not.toBeChecked()
  await expect(page.locator('h1')).toHaveCSS('color', 'rgb(36, 72, 231)')
})

test('desktop G2 rail starts with three and a half cards and can be reversed', async ({ page }) => {
  await page.setViewportSize({ width: 1460, height: 800 })
  await page.goto('/#reviews')
  const rail = page.locator('#review-rail')
  const fraction = () =>
    rail.evaluate((node) => {
      const last = Math.max(
        ...Array.from(node.querySelectorAll('a'), (card) => card.getBoundingClientRect().left),
      )
      const width = node.firstElementChild!.getBoundingClientRect().width
      return (node.getBoundingClientRect().right - last) / width
    })
  await expect.poll(fraction).toBeCloseTo(0.5, 2)
  for (const step of [1, -1]) {
    const control = page.getByRole('button', {
      name: step > 0 ? 'Next review' : 'Previous review',
      exact: true,
    })
    for (let i = 1; i <= 5; i++) {
      await expect(control).toBeEnabled()
      await control.click()
      const index = step > 0 ? i % 4 : (5 - i) % 4
      await expect(rail).toHaveAttribute('data-first', String(index))
      await expect(rail).not.toHaveAttribute('data-moving', 'true')
      await expect(rail.locator('a')).toHaveCount(4)
      await expect.poll(fraction).toBeCloseTo(0.5, 2)
    }
  }
})

test('use cases FAQ keeps the page paper', async ({ page }) => {
  await page.goto('/use-cases')
  const faq = page.locator('.native-use-cases-faq')
  await expect(faq).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)')
  await expect(faq.locator('.faq-icon-wrap').first()).toHaveCSS('width', '14px')
  await expect(faq.locator('.faq-vertical-line').first()).toHaveCSS('height', '14px')
  await expect(faq.locator('.faq-horizontal-line').first()).toHaveCSS('width', '14px')
  await expect(faq.locator('.faq-horizontal-line').first()).toHaveCSS('height', '2px')
})
