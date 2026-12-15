import { expect, test } from '@playwright/test'

test('homepage follows the new design and reserves the shared header height', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('.redesign-hero__content')).toHaveCSS('opacity', '1')
  await expect(page.locator('.redesign-home')).toHaveCSS('background-color', 'rgb(250, 249, 246)')
  await expect(page.locator('.redesign-hero__media')).toHaveCSS('width', '1392px')
  await expect(page.locator('.redesign-hero__media')).toHaveCSS('border-radius', '32px')
  await expect(page.locator('header .brand__wordmark')).toHaveText('Noumi.ai')
  const cards = page.locator('.redesign-feature')
  await expect(cards).toHaveCount(3)
  await expect(cards.nth(0)).toContainText('Specialist-Level')
  await expect(cards.nth(1)).toContainText('Knowledge')
  await expect(cards.nth(2)).toContainText('privacy and security')
  const header = await page.locator('header').boundingBox()
  const hero = await page.locator('.redesign-hero__media').boundingBox()
  expect(hero!.y - header!.height).toBe(20)
  await cards.nth(1).scrollIntoViewIfNeeded()
  await expect(cards.nth(1).locator('h3')).toHaveCSS('color', 'rgb(32, 33, 31)')
})

test('Features and the three detail pages share the homepage background', async ({ page }) => {
  await page.goto('/')
  const paper = await page.locator('.redesign-home').evaluate(el => getComputedStyle(el).backgroundColor)
  for (const path of [
    '/features',
    '/features/autonomous-execution',
    '/features/persistent-memory',
    '/features/self-evolving-skills',
  ]) {
    await page.goto(path)
    const surface = path === '/features' ? 'main.fl-page' : 'main :is(.ae-hero, .pm-hero)'
    await expect(page.locator(surface)).toHaveCSS('background-color', paper)
    await expect(page.locator('#final-cta')).toHaveCSS('background-color', paper)
    await expect(page.locator('main .fl-aura')).toHaveCount(0)
    for (const section of await page.locator('main .sec').all()) {
      await expect(section).toHaveCSS('background-color', paper)
    }
  }
})

test('feature details use the homepage heading and text fonts', async ({ page }) => {
  await page.goto('/')
  const heading = await page.locator('main h1').evaluate(el => getComputedStyle(el).fontFamily)
  const body = await page.locator('.redesign-hero__copy').evaluate(el => getComputedStyle(el).fontFamily)
  for (const slug of ['autonomous-execution', 'persistent-memory', 'self-evolving-skills']) {
    await page.goto('/features/' + slug)
    await expect(page.locator('main .cta-band')).toHaveCount(0)
    await expect(page.locator('main .feature-action a')).toHaveText('Try Noumi Free')
    await expect(page.locator('#final-cta a')).toHaveText('Try Noumi Free')
    await expect(page.locator('main h1')).toHaveCSS('font-family', heading)
    await expect(page.locator('main h1 em')).toHaveCSS('font-style', 'normal')
    await expect(page.locator('.site-nav a').first()).toHaveCSS('font-family', body)
    await expect(page.locator('main .faq-q').first()).toHaveCSS('font-family', body)
    const families = await page.locator('main *').evaluateAll(nodes =>
      Array.from(new Set(nodes.filter(el =>
        !el.matches('style, script, noscript') && Array.from(el.childNodes).some(
          child => child.nodeType === Node.TEXT_NODE && child.textContent?.trim(),
        ),
      ).map(el => getComputedStyle(el).fontFamily))),
    )
    expect(families.sort()).toEqual([body, heading].sort())
  }
})

test('all gallery cases, local images, English copy and accessible lightbox', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('.pill')).toHaveCount(5)
  let count = 0
  for (let cat = 0; cat < 5; cat++) {
    await page.locator('.pill').nth(cat).click()
    const total = await page.locator('.sidebar .case-item').count()
    for (let index = 0; index < total; index++) {
      await page.locator(`.sidebar .case-item[data-index="${index}"]`).click()
      await expect(page.locator(`.sidebar .case-item[data-index="${index}"]`)).toHaveAttribute(
        'aria-selected',
        'true',
      )
      await expect(page.locator('.case-fade')).toHaveClass(/in/)
      await expect(page.locator('.msg-user')).not.toBeEmpty()
      await expect
        .poll(() =>
          page
            .locator('.media-block img')
            .evaluateAll((images) =>
              images.every(
                (image) =>
                  (image as HTMLImageElement).complete &&
                  (image as HTMLImageElement).naturalWidth > 0,
              ),
            ),
        )
        .toBe(true)
      count++
    }
  }
  expect(count).toBe(16)
  await expect(page.locator('html')).toHaveAttribute('lang', 'en')
  await expect(page.locator('#langSwitch')).toHaveCount(0)
  await page.locator('.media-block').first().click()
  await expect(page.getByRole('dialog')).toBeVisible()
  await page.keyboard.press('Tab')
  await expect(page.getByRole('button', { name: 'Close', exact: true })).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toBeHidden()
  await expect(page.locator('.media-block').first()).toBeFocused()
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
        const title = page.locator('.redesign-hero__title-main')
        expect(await title.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true)
      }
    }
    expect(errors).toEqual([])
  })
}

test('reduced motion leaves hero copy visible and still', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  await expect(page.locator('.redesign-hero__content')).toHaveCSS('opacity', '1')
  await expect(page.locator('.redesign-hero__content')).toHaveCSS('animation-name', 'none')
})

test('mobile menu closes on navigation and About copy has contrast', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 900 })
  await page.goto('/')
  await page.locator('.mobile-nav__summary').click()
  await expect(page.locator('.mobile-nav__toggle')).toBeChecked()
  await page.locator('.mobile-nav__panel').getByRole('link', { name: 'About', exact: true }).click()
  await expect(page).toHaveURL(/\/about$/)
  await expect(page.locator('.mobile-nav__toggle')).not.toBeChecked()
  await expect(page.locator('h1')).toHaveCSS('color', 'rgb(59, 63, 67)')
})

test('gallery ignores stored language and cancels obsolete transitions', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('noumi-cookie-consent', JSON.stringify({ version: 3, locale: true }))
    localStorage.setItem('noumi-usecases-lang', 'zh')
  })
  await page.goto('/')
  await expect(page.locator('.pill')).toHaveCount(5)
  await expect(page.locator('.hero-title')).toHaveText('What you can deliver with Noumi')
  await expect(page.locator('#langSwitch')).toHaveCount(0)
  await expect(page.locator('html')).toHaveAttribute('lang', 'en')
  await page.locator('.case-item[data-index="1"]').click()
  await page.locator('.pill').last().click()
  await expect(page.locator('.case-fade')).toHaveClass(/in/)
  await expect(page.locator('.msg-user')).toContainText('FRD')
})

test('homepage gallery resets the shared hero padding and use cases FAQ keeps the page paper', async ({
  page,
}) => {
  await page.goto('/')
  await expect(page.locator('.home-usecases .hero')).toHaveCSS('padding-top', '0px')
  await page.goto('/use-cases')
  const faq = page.locator('.native-use-cases-faq')
  await expect(faq).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)')
  await expect(faq.locator('.faq-icon-wrap').first()).toHaveCSS('width', '14px')
  await expect(faq.locator('.faq-vertical-line').first()).toHaveCSS('height', '14px')
  await expect(faq.locator('.faq-horizontal-line').first()).toHaveCSS('width', '14px')
  await expect(faq.locator('.faq-horizontal-line').first()).toHaveCSS('height', '2px')
})
