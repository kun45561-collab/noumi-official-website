/* Run against the built site. Never send analytics or change the system clipboard. */
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { chromium } from 'playwright'

const base = new URL(process.argv[2] || 'http://127.0.0.1:3000')
const matrix = '/resources/rfp-compliance-matrix-template'
const skill = '/resources/account-research-brief-for-a-first-sales-call'
const screens = [
  [1440, 900],
  [1440, 768],
  [820, 900],
  [390, 844],
  [320, 830],
]
const cards = '.fl-grid .fl-card'
const settle = (page) => page.evaluate(() => document.fonts.ready.then(() => true))
async function open(page, path) {
  const response = await page.goto(new URL(path, base).href, { waitUntil: 'load' })
  assert.equal(response.status(), 200, path)
  await settle(page)
  assert.equal(await page.locator('h1').count(), 1)
  assert.equal(
    await page.evaluate(() => document.documentElement.scrollWidth > innerWidth),
    false,
    path,
  )
}

async function align(page, label, columns) {
  const groups = await page.locator('.fl-grid').evaluateAll((grids) =>
    grids.map((grid) =>
      [...grid.querySelectorAll('.fl-card')].map((card) => {
        const rect = (sel) => card.querySelector(sel).getBoundingClientRect()
        const preview = rect('.fl-cover'),
          primary = rect(
            card.dataset.resourceSlug === 'vendor-escalation-email-template'
              ? 'a[data-resource-action="preview"][href="/resources/vendor-escalation-email-template#email-template"]'
              : '[data-resource-action="download"],[data-resource-action="copy"]',
          ),
          share = rect('[data-resource-action="share"]')
        // Measure underlying row tracks. Hover raises the quick actions by 6px.
        const transform = getComputedStyle(card.querySelector('.fl-quick')).transform
        const shift = transform === 'none' ? 0 : new DOMMatrix(transform).m42
        return [
          preview.top,
          preview.bottom,
          rect('h3').top,
          rect('.fl-card-meta').top,
          primary.top - shift,
          primary.bottom - shift,
          share.top - shift,
          share.bottom - shift,
        ]
      }),
    ),
  )
  const active = groups.filter((rows) => rows.length)
  assert.ok(active.length, label + ' has no cards')
  let count = 0
  for (const grid of active) {
    for (let i = 0; i < grid.length; i += columns) {
      const row = grid.slice(i, i + columns)
      for (const k of row[0].keys()) {
        const values = row.map((card) => card[k])
        assert.ok(
          Math.max(...values) - Math.min(...values) <= 2,
          label + ' row ' + i + ' slot ' + k + ' ' + values,
        )
      }
      if (i) assert.ok(row[0][0] > grid[i - 1][1])
      count += row.length
    }
  }
  console.log(label, count, 'cards')
}

async function screen(browser, width, height) {
  const label = width + 'x' + height,
    touch = width <= 820,
    columns = width > 1100 ? 3 : width > 760 ? 2 : 1
  const context = await browser.newContext({
    viewport: { width, height },
    hasTouch: touch,
    isMobile: touch,
    reducedMotion: 'reduce',
    acceptDownloads: true,
  })
  try {
    await context.route('**/*', (route) => {
      const req = route.request()
      if (new URL(req.url()).origin !== base.origin || req.method() === 'POST') return route.abort()
      return route.continue()
    })
    // Only replace the clipboard sink. Use the real resource action and downloaded file.
    await context.addInitScript(() =>
      Object.defineProperty(navigator, 'clipboard', {
        configurable: true,
        value: {
          writeText: async (value) => {
            window.qaCopy = value
          },
        },
      }),
    )
    const p = await context.newPage()
    p.setDefaultTimeout(10000)
    await open(p, '/resources')
    await p.getByRole('button', { name: 'Necessary only', exact: true }).click()
    await p.locator('.cookie-consent').waitFor({ state: 'hidden' })
    await align(p, label, columns)
    const card = p.locator(cards + '[data-resource-slug="rfp-compliance-matrix-template"]').first()
    assert.equal(await card.locator('.fl-card-title a').getAttribute('href'), matrix)
    if (!touch) {
      await card.hover()
      const share = card.locator('[data-resource-action="share"]')
      assert.ok((await share.boundingBox()).height >= 44)
      await share.click()
      await p.waitForFunction(() => window.qaCopy)
      assert.equal(
        await p.evaluate(() => window.qaCopy),
        new URL(matrix + '?src=share_link', base).href,
      )
      await align(p, label + ' share', columns)
      await p
        .locator(cards + ' h3 a')
        .nth(1)
        .evaluate((link) => {
          link.textContent +=
            ' for enterprise sales engineers evaluating a multi-region deployment with their customer'
        })
      await align(p, label + ' long', columns)
    } else {
      const actions = card.locator('.fl-quick [data-resource-action]')
      assert.equal(await actions.count(), 2)
      for (const button of await actions.all()) {
        const box = await button.boundingBox()
        assert.ok(box && box.width >= 44 && box.height >= 44)
      }
    }
    await p.locator('.fl-seg').getByRole('link', { name: 'Templates', exact: true }).click()
    await p.locator('.fl-seg a[aria-current="page"]').filter({ hasText: 'Templates' }).waitFor()
    await align(p, label + ' filtered', columns)
    await p.locator('input[data-resource-search]').fill('RFP compliance matrix template Excel')
    await p.waitForFunction(
      () =>
        location.search.includes('q=') &&
        document.querySelector('.fl-cell .fl-card-title a')?.getAttribute('href') ===
          '/resources/rfp-compliance-matrix-template',
    )
    const link = p.locator('.fl-cell .fl-card-title a').first()
    await link.focus()
    await link.press('Enter')
    await p.waitForURL(new URL(matrix, base).href)
    await settle(p)
    const action = p.locator('.fl-actions [data-resource-action="download"]')
    await action.waitFor()
    await p.waitForFunction(() => scrollY === 0)
    const area = await action.boundingBox(),
      proof = await p.locator('.fl-proof').boundingBox()
    console.log(label, 'action at', area.y, 'preview at', proof.y)
    assert.ok(area.height >= 44 && area.y + area.height < height)
    if (width === 390) assert.ok(proof.y + 110 < height, 'matrix preview must be visible')
    await action.click()
    const dialog = p.getByRole('dialog').filter({ hasText: 'Subscribe & download' })
    const [download] = await Promise.all([
      p.waitForEvent('download'),
      dialog.getByRole('link', { name: 'Just download', exact: true }).click(),
    ])
    await dialog.waitFor({ state: 'hidden' })
    await p.locator('.fl-share-nudge').waitFor()
    const bytes = await readFile(await download.path())
    assert.match(download.suggestedFilename(), /\.xlsx$/i)
    assert.equal(bytes.readUInt32LE(0), 0x04034b50)
    const expected = await context.request.get(
      new URL(await action.getAttribute('href'), base).href,
    )
    assert.ok(expected.ok() && bytes.equals(await expected.body()))
    await open(p, skill)
    const copy = p.locator('[data-resource-action="skill-copy"]')
    await copy.click()
    await p.locator('[data-resource-action="skill-copy"][data-copy-state="copied"]').waitFor()
    const original = await context.request.get(
      new URL('/assets/free-library/' + skill.split('/').pop() + '/SKILL.md', base).href,
    )
    assert.ok(original.ok())
    assert.equal(await p.evaluate(() => window.qaCopy), await original.text())
    assert.equal(await p.evaluate(() => document.documentElement.scrollWidth > innerWidth), false)
  } finally {
    await context.close()
  }
}

async function main() {
  const browser = await chromium.launch(
    process.env.CHROME_CHANNEL ? { channel: process.env.CHROME_CHANNEL } : {},
  )
  try {
    for (const [w, h] of screens) await screen(browser, w, h)
    const context = await browser.newContext({ javaScriptEnabled: false })
    const page = await context.newPage()
    await context.route('**/*', (route) =>
      new URL(route.request().url()).origin === base.origin ? route.continue() : route.abort(),
    )
    await open(page, '/resources')
    assert.ok((await page.locator(cards).count()) >= 24)
    assert.ok(await page.locator('a[rel=next]').count())
    await open(page, matrix)
    assert.ok(await page.locator('.fl-actions a[download]').count())
    assert.ok(await page.locator('.fl-proof img').count())
    assert.ok(await page.locator('.fl-faq details').count())
    await context.close()
  } finally {
    await browser.close()
  }
}
main().catch((error) => {
  console.error(error)
  process.exitCode = 1
})
