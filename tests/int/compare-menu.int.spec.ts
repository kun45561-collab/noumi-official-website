import { describe, expect, it } from 'vitest'

import type { MenuSetting } from '@/payload-types'
import { withComparisonMenuLinks } from '@/lib/site/compare-menu'
const products = [
  'chatgpt',
  'claude',
  'sifthub',
  'loopio',
  'responsive',
  'inventive-ai',
  'microsoft-365-copilot',
  'qorusdocs',
  'gemini',
].map((name) => `/compare/noumi-vs-${name}`)
const topics = [
  '/blog',
  '/blog?category=productivity',
  '/blog?category=tutorials',
  '/blog?category=ai-tools',
]
const topLinks = [
  ...topics,
  '/compare',
  ...products.slice(0, 5),
  '/resources',
  '/resources/templates',
  '/resources/ai-skills',
]
const footLinks = ['/compare', ...products]
type Menu = Pick<MenuSetting, 'header' | 'footer'>
const hrefs = (links: { href: string }[]) => links.map((link) => link.href)

describe('comparison menu synchronization', () => {
  it('upgrades the published Blog menu and adds Compare immediately after Product', () => {
    const result = withComparisonMenuLinks({
      header: [{ id: 'blog', label: 'Blog', href: '/blog' }],
      footer: [
        { title: 'Product', links: [] },
        { title: 'Company', links: [] },
      ],
    })
    expect(result.header[0]).toMatchObject({ id: 'blog', label: 'Resources' })
    expect(hrefs(result.header[0].children!)).toEqual(topLinks)
    expect(result.footer.map((column) => column.title)).toEqual(['Product', 'Compare', 'Company'])
  })

  it('adds missing destinations while preserving editorial settings, IDs and unrelated groups', () => {
    const menu: Menu = {
      header: [
        { id: 'features', label: 'Our product', href: '/features', hidden: false },
        {
          id: 'resources',
          label: 'Resources',
          href: '/blog',
          hidden: true,
          children: [
            { label: 'vs Gong', href: '/compare/noumi-vs-gong' },
            { id: 'custom', label: 'Customer stories', href: '/stories', hidden: false },
            {
              id: 'existing',
              label: 'Compare with ChatGPT',
              href: '/compare/noumi-vs-chatgpt',
              hidden: true,
            },
          ],
        },
      ],
      footer: [
        {
          id: 'company',
          title: 'Company',
          hidden: true,
          links: [{ id: 'contact', label: 'Email us', href: 'mailto:official@noumi.ai' }],
        },
        {
          id: 'compare',
          title: 'Compare',
          hidden: false,
          links: [
            { id: 'overview', label: 'Explore alternatives', href: '/compare', hidden: true },
          ],
        },
      ],
    }
    const original = structuredClone(menu)
    const result = withComparisonMenuLinks(menu)

    expect(menu).toEqual(original)
    expect(result.header[0]).toEqual(original.header![0])
    expect(result.footer[0]).toEqual(original.footer![0])
    expect(result.header[1]).toMatchObject({
      id: 'resources',
      label: 'Resources',
      href: '/blog',
      hidden: true,
    })
    expect(result.header[1].children).toContainEqual({
      id: 'existing',
      label: 'vs ChatGPT',
      href: products[0],
      hidden: true,
    })
    expect(result.header[1].children).toContainEqual(original.header![1].children![1])
    expect(result.footer[1]).toMatchObject({ id: 'compare', title: 'Compare', hidden: false })
    expect(result.footer[1].links![0]).toEqual({
      ...original.footer![1].links![0],
      label: 'All comparisons',
    })
    expect(hrefs(result.header[1].children!)).toEqual([...topLinks, '/stories'])
    expect(hrefs(result.footer[1].links!)).toEqual(footLinks)
    expect(withComparisonMenuLinks(result)).toEqual(result)
  })

  it('adds missing groups without displacing the existing navigation', () => {
    const menu: Menu = {
      header: [{ id: 'home', label: 'Home', href: '/' }],
      footer: [{ id: 'legal', title: 'Legal', links: [{ label: 'Privacy', href: '/privacy' }] }],
    }
    const result = withComparisonMenuLinks(menu)
    expect(result.header[0]).toEqual(menu.header![0])
    expect(result.footer[0]).toEqual(menu.footer![0])
    expect(result.header[1]).toMatchObject({ label: 'Resources', href: '/blog' })
    expect(result.header[1].children![0]).toEqual({ label: 'Blog', href: '/blog' })
    expect(result.footer[1].title).toBe('Compare')
    expect(hrefs(result.header[1].children!)).toEqual(topLinks)
    expect(hrefs(result.footer[1].links!)).toEqual(footLinks)
  })

  it('initializes absent menus with usable defaults and remains idempotent', () => {
    const result = withComparisonMenuLinks({ header: null, footer: null })
    expect(result.header.map((item) => item.label)).toEqual([
      'Features',
      'Plugins',
      'Use Cases',
      'Resources',
      'Pricing',
      'About Us',
    ])
    const resources = result.header.find((item) => item.label === 'Resources')!
    expect(hrefs(resources.children!)).toEqual(topLinks)
    expect(result.footer).toHaveLength(1)
    expect(result.footer[0].title).toBe('Compare')
    expect(hrefs(result.footer[0].links!)).toEqual(footLinks)
    expect(withComparisonMenuLinks(result)).toEqual(result)
  })
})
