import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it } from 'vitest'

import { DeliverableCard } from '@/components/site/plugins/PluginCards'
import { PluginsDirectory } from '@/components/site/plugins/PluginsDirectory'
import { RelatedLibraryCards } from '@/components/site/plugins/RelatedLibraryCards'
import {
  PLUGINS_HUB_META,
  getAllPlugins,
  getCrossClusterLinks,
  getPluginBySlug,
} from '@/lib/site/plugins-catalog'

function markup(element: React.ReactElement) {
  return new DOMParser().parseFromString(renderToStaticMarkup(element), 'text/html')
}

it('keeps the app link in category headers and out of the plugin overview header', () => {
  const overview = markup(<PluginsDirectory />)
  expect(overview.querySelector('.pl-hero-head p')?.textContent).toBe(PLUGINS_HUB_META.lead)
  expect(overview.querySelector('.pl-hero-head a')).toBeNull()
  expect(overview.querySelector('.pl-endcta a[href]')).not.toBeNull()

  const skills = markup(<PluginsDirectory activeCategory="skills" />)
  expect(skills.querySelector('.pl-hero-head a[href]')?.getAttribute('data-analytics-cta-id')).toBe(
    'plugins_skills_hero',
  )
})

it.each([
  { activeCategory: 'all', initialQuery: '' },
  { activeCategory: 'skills', initialQuery: '' },
  { activeCategory: 'packages', initialQuery: '' },
  { activeCategory: 'all', initialQuery: 'draw.io' },
  { activeCategory: 'all', initialQuery: 'sales' },
] as const)(
  'keeps package logos, counts and skill formats for $activeCategory / $initialQuery',
  (props) => {
    const doc = markup(<PluginsDirectory {...props} />)
    const cards = doc.querySelectorAll('.pl-gal-card')
    expect(cards.length).toBeGreaterThan(0)
    for (const card of cards) {
      const slug = card.getAttribute('href')!.split('/').pop()!
      const item = getPluginBySlug(slug)!
      if (item.category === 'packages') {
        expect(card.querySelector('.pl-gal-meta, .pl-cover-mark')).toBeNull()
        const tools = item.connectors!.slice(0, 3)
        const logos = card.querySelector<HTMLElement>('.pl-cover-box > .pl-cover-logos')!
        expect(logos.querySelectorAll('svg')).toHaveLength(tools.length)
        expect(logos.textContent?.trim()).toBe('')
        expect(logos.getAttribute('aria-label')).toBe(tools.join(', '))
        expect(logos.title).toBe(tools.join(', '))
        expect(card.querySelector('.pl-package-heading .pl-gal-title')?.textContent).toBe(item.name)
        const count = card.querySelector<HTMLElement>('.pl-package-heading .pl-package-count')!
        expect(count.querySelector('svg[aria-hidden="true"]')).not.toBeNull()
        expect(count.textContent).toBe(`${item.components.length} skills`)
        expect(count.title).toBe(item.components.map((skill) => skill.name).join(', '))
        expect(card.textContent).not.toMatch(/works? with/i)
      } else {
        expect(card.querySelectorAll('.pl-cover-box > .pl-cover-mark')).toHaveLength(1)
        expect(card.querySelector('.pl-gal-meta')).not.toBeNull()
        expect(
          card.querySelector('.pl-gal-meta .pl-cover-mark, .pl-package-count, .pl-cover-logos'),
        ).toBeNull()
      }
      const img = card.querySelector<HTMLImageElement>('.pl-cover-sheet img')!
      expect(img.style.width).toBe(item.crop ? item.crop[0] + '%' : '')
      expect(card.querySelector('.pl-gal-desc')?.textContent).toBe(item.summary)
    }
  },
)

it('keeps directory framing out of detail previews and illustrated library links', () => {
  const skill = getAllPlugins().find((item) => item.category === 'skills' && item.crop)!
  const doc = markup(<DeliverableCard item={skill} />)
  expect(doc.querySelector('.pl-cover-sheet img[style]')).toBeNull()
  expect(doc.querySelector('.pl-cover-box .pl-cover-mark')).toBeNull()
  const pkg = getAllPlugins().find((item) => item.category === 'packages')!
  const related = markup(<DeliverableCard item={pkg} />)
  expect(related.querySelector('.pl-package-count')).toBeNull()
  expect(related.querySelector('.pl-gal-meta .pl-cover-logos')).not.toBeNull()
  for (const item of getAllPlugins()) {
    const links = getCrossClusterLinks(item)
    const library = markup(<RelatedLibraryCards links={links} />)
    expect(library.querySelectorAll('.pl-library-sheet img')).toHaveLength(links.length)
    expect(library.querySelector('.pl-gal-card, .pl-library-sheet img[style]')).toBeNull()
  }
})

it('links directly to the presales playbook from the directory and related cards', () => {
  const path = '/use-cases-playbook/presales-consultant'
  const doc = markup(<PluginsDirectory activeCategory="all" initialQuery="" />)
  expect(doc.querySelector('.pl-xlink-card')?.getAttribute('href')).toBe(path)
  const links = getAllPlugins()
    .flatMap(getCrossClusterLinks)
    .filter((link) => link.kind === 'Playbook')
  expect(links.length).toBeGreaterThan(0)
  for (const link of links) expect(link.href).toBe(path)
})

it('offers a native workflow submission on cold page loads with the same category and search', () => {
  const doc = markup(<PluginsDirectory activeCategory="skills" initialQuery="sales" />)
  const form = doc.querySelector<HTMLFormElement>('#plugin-workflows')!
  expect(form.getAttribute('action')).toBe('/plugins/skills#browse')
  expect(form.method).toBe('get')
  expect(form.querySelector<HTMLInputElement>('input[name="q"]')?.value).toBe('sales')
  const buttons = doc.querySelectorAll<HTMLButtonElement>('.pl-wf-chip, .pl-s-lens, .pl-core-hub')
  expect(buttons.length).toBeGreaterThan(5)
  for (const button of buttons) {
    expect(button.form).toBe(form)
    expect(button.type).toBe('submit')
    expect(button.name).toBe(button.value === 'all' ? '' : 'workflow')
    expect(button.value).toBe(button.dataset.pluginValue)
  }
})
