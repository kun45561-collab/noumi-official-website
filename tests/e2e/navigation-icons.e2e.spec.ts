import { expect, test } from '@playwright/test'
import { USECASE_MENU_LINKS } from '../../src/lib/site/usecase-library-routes'

for (const width of [1440, 320]) {
  test(`Use Cases and Plugins keep distinct artwork at ${width}px`, async ({ page }) => {
    const mobile = width === 320
    await page.setViewportSize({ width, height: 844 })
    await page.goto('http://localhost:3000/plugins')
    const consent = page.getByRole('button', { name: 'Necessary only' })
    await consent.click()
    await expect(consent).toBeHidden()
    const nav = page.locator(mobile ? '.mobile-nav' : '.site-nav')
    if (mobile) await nav.locator('.mobile-nav__summary').click()
    const menu = nav.locator('.use-cases-nav details')
    if (mobile) await menu.locator('summary').click()
    else await menu.locator('summary').hover()
    const icons = menu.locator('a > svg')
    await expect(icons).toHaveCount(USECASE_MENU_LINKS.length)
    await expect(icons.last()).toBeVisible()
    const artwork = await icons.evaluateAll((nodes) =>
      nodes.map((node) => ({
        href: node.closest('a')?.getAttribute('href'),
        size: node.getBoundingClientRect().width,
        surface: getComputedStyle(node).backgroundColor,
        drawing: node.innerHTML,
        colors: new Set(
          Array.from(node.querySelectorAll('[fill]'), (child) => child.getAttribute('fill')),
        ).size,
      })),
    )
    expect(artwork.map((item) => item.href)).toEqual(USECASE_MENU_LINKS.map((link) => link.href))
    expect(new Set(artwork.map((item) => item.drawing)).size).toBe(artwork.length)
    for (const icon of artwork) {
      expect(icon.size).toBe(32)
      expect(icon.surface).not.toBe('rgba(0, 0, 0, 0)')
      expect(icon.colors).toBeGreaterThan(1)
    }

    await menu.locator('a').last().focus()
    await expect(icons.last()).toBeInViewport()
    await page.keyboard.press('Escape')
    if (mobile) {
      await expect(nav.locator('.mobile-nav__toggle')).toBeFocused()
      await nav.locator('.mobile-nav__summary').click()
    } else {
      await expect(menu.locator('summary')).toBeFocused()
    }
    const plugins = nav.locator('.managed-nav-group--plugins')
    if (mobile) await plugins.locator('summary').click()
    else await plugins.locator('summary').hover()
    await expect(plugins.locator('.pl-dd-samples').first()).toBeVisible()
    expect(
      await plugins
        .locator('.pl-dd-samples')
        .evaluateAll((groups) => groups.map((group) => group.childElementCount)),
    ).toEqual([5, 3, 3, 3, 3])
    if (mobile) {
      const cta = nav.locator('.mobile-nav__cta')
      await cta.click({ trial: true })
      await expect(cta).toBeInViewport({ ratio: 0.99 })
    }
  })
}
