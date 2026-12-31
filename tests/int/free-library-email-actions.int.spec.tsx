import { cleanup, fireEvent, render } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { DetailActions, PrimaryAction } from '@/components/site/free-library/FreeLibraryControls'
import { EmailReader } from '@/components/site/free-library/EmailReader'
import { cardFor } from '@/lib/site/free-library-cards'
import { bySlug } from '@/lib/site/free-library'

const capture = vi.hoisted(() => vi.fn())
vi.mock('@/components/site/OfficialAnalyticsProvider', () => ({
  useOfficialAnalytics: () => ({ capture }),
}))

const resource = bySlug('vendor-escalation-email-template')!
const item = cardFor(resource)
const path = '/resources/' + item.slug

afterEach(() => {
  cleanup()
  history.replaceState(null, '', '/')
  vi.clearAllMocks()
})

describe('Copyable vendor email', () => {
  it('opens the blank version of the current email on each use, with just one event per click', () => {
    history.replaceState(null, '', path)
    const { container } = render(
      <>
        <DetailActions item={item} />
        <EmailReader item={item} messages={resource.messages!} />
      </>,
    )
    const actions = container.querySelector('.fl-actions')!
    expect(actions.querySelectorAll('.fl-btn')).toHaveLength(2)
    expect(actions.querySelector('[data-resource-action="share"]')).toBeTruthy()
    expect(actions.querySelector('[download]')).toBeNull()
    const link = actions.querySelector<HTMLAnchorElement>('a[href="#email-template"]')!
    link.addEventListener('click', (event) => event.preventDefault())
    expect(link.textContent).toContain('Use blank template')
    const tab = container.querySelector('#email-template')!
    fireEvent.click(container.querySelector('[data-stage="2"]')!)
    for (let count = 1; count <= 2; count++) {
      capture.mockClear()
      fireEvent.click(link)
      expect(tab.getAttribute('aria-pressed')).toBe('true')
      expect(document.activeElement).toBe(tab)
      expect(container.querySelector('#subject')?.textContent).toBe(
        resource.messages![2].template.subject,
      )
      expect(capture).toHaveBeenCalledTimes(1)
      expect(capture).toHaveBeenCalledWith(
        'official_cta_clicked',
        expect.objectContaining({
          placement: 'detail',
          resource_id: item.slug,
          cta_id: 'free_resource_email_template_detail',
        }),
      )
      history.replaceState(null, '', path + '#email-template')
      fireEvent.click(container.querySelector('#email-example')!)
      expect(tab.getAttribute('aria-pressed')).toBe('false')
    }
  })

  it('still deep-links to the blank template from a library card', () => {
    const { container } = render(<PrimaryAction item={item} compact />)
    const action = container.querySelector('a')!
    expect(action.getAttribute('href')).toBe(path + '#email-template')
    expect(action.dataset.resourcePlacement).toBe('card')
  })
})
