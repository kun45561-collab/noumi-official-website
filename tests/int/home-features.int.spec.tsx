import { existsSync } from 'node:fs'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { Deliverables } from '@/components/site/official/Deliverables'
import { ExpertiseCards } from '@/components/site/official/ExpertiseCards'
import { WorkflowCards } from '@/components/site/official/WorkflowCards'
import { ProjectCapabilities } from '@/components/site/official/headlands/ProjectCapabilities'
import { productEntry } from '@/components/site/official/headlands/productEntry'

function markup(element: React.ReactElement) {
  const root = document.createElement('div')
  root.innerHTML = renderToStaticMarkup(element)
  return root
}

function checkAssets(root: HTMLElement) {
  for (const image of root.querySelectorAll('img')) {
    const src = image.getAttribute('src')
    expect(src).toMatch(/^\/assets\//)
    expect(existsSync('public' + src), src ?? 'Missing image').toBe(true)
  }
  for (const source of root.querySelectorAll<HTMLSourceElement>(
    'picture source[type="image/avif"]',
  )) {
    expect(source.sizes).toContain('max-width')
    for (const candidate of source.srcset.split(', ')) {
      const [url, size] = candidate.split(' ')
      expect(size).toMatch(/^\d+w$/)
      expect(existsSync('public' + url), url).toBe(true)
    }
  }
}

describe('Homepage project examples', () => {
  it('exposes one accessible preview per document even when the rail wraps', () => {
    const section = markup(<Deliverables />)
    const actions = Array.from(section.querySelectorAll('a'), (a) => a.getAttribute('href'))
    expect(actions).toEqual(['/use-cases-library', productEntry('/')])
    expect(actions[1]).not.toMatch(/^https:\/\/(?:www\.)?noumi\.ai\/auth\/?$/)
    const documents = section.querySelectorAll('button[aria-haspopup="dialog"][tabindex="0"]')
    expect(documents).toHaveLength(10)
    expect(new Set(Array.from(documents, (button) => button.getAttribute('aria-label'))).size).toBe(
      10,
    )
    expect(section.querySelector('[aria-hidden="true"] button[tabindex="0"]')).toBeNull()
    for (const button of documents) {
      expect(button.querySelector('picture source[type="image/avif"]')).not.toBeNull()
    }
    checkAssets(section)
  })

  it('keeps all four cards, the plugin directories and the scheduled tasks example', () => {
    const cards = markup(
      <>
        <WorkflowCards />
        <ExpertiseCards />
      </>,
    )
    expect(cards.querySelectorAll('article')).toHaveLength(4)
    expect(Array.from(cards.querySelectorAll('a'), (a) => a.getAttribute('href'))).toEqual([
      '/plugins/connectors',
      '/plugins/skills',
    ])
    expect(cards.querySelectorAll('img[src^="/assets/home/connectors/"]')).toHaveLength(19)
    expect(cards.querySelector('img[src="/assets/home/scheduled-tasks.webp"]')).not.toBeNull()
    expect(cards.querySelectorAll('#expertise-and-guidance li')).toHaveLength(6)
    checkAssets(cards)
  })

  it('shows just the project stack between expertise and the template library', () => {
    const chapters = markup(<ProjectCapabilities />)
    expect(Array.from(chapters.querySelectorAll('article'), (e) => e.id)).toEqual(['guidance'])
    expect(chapters.querySelector('#context, .folio-tabs')).toBeNull()
    expect(chapters.textContent).not.toMatch(/Spot gaps|Flag risks|Stop starting from scratch/)
    const cards = chapters.querySelectorAll('#guidance .project-stack-card')
    expect(Array.from(cards, (card) => card.getAttribute('aria-labelledby'))).toEqual([
      'cloud-drive-title',
      'knowledge-base-title',
      'memory-title',
    ])
    expect(Array.from(cards, (card) => card.querySelectorAll('h4 button').length)).toEqual([
      3, 4, 3,
    ])
    for (const card of cards) {
      const active = card.querySelectorAll('button[aria-expanded="true"]')
      expect(active).toHaveLength(1)
      expect(card.querySelectorAll('.project-point-progress')).toHaveLength(1)
      expect(card.querySelector('li[data-expanded="true"] .project-point-progress')).not.toBeNull()
      expect(card.querySelector('.drive-playback, .memory-playback')).toBeNull()
      const id = active[0].getAttribute('aria-controls')
      expect(card.querySelector('#' + id)?.getAttribute('aria-hidden')).toBe('false')
    }
    expect(cards[0].querySelector('.org-organize')?.textContent).toBe('Auto-organize')
    expect(cards[0].querySelectorAll('.org-item img')).toHaveLength(24)
    expect(cards[0].textContent).not.toMatch(/\bApply\b/)
    expect(cards[2].querySelector('iframe')?.getAttribute('sandbox')).toBe('allow-scripts')
    checkAssets(chapters)
    for (const name of ['precise-citations.webp', 'proposal-memory.html']) {
      expect(existsSync('public/assets/home/headlands/' + name), name).toBe(true)
    }
  })
})
