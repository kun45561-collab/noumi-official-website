import { JSDOM } from 'jsdom'
import responsiveImages from '../../src/lib/site/responsive-images.json' with { type: 'json' }

const normalize = (text = '') => text.replace(/[’']/g, "'").replace(/\s+/g, ' ').trim()

async function read(origin, path, format) {
  const response = await fetch(new URL(path, origin), { signal: AbortSignal.timeout(20_000) })
  if (!response.ok) throw new Error(`${path}: HTTP ${response.status}`)
  return format === 'json' ? response.json() : JSDOM.fragment(await response.text())
}

export async function verifyPublishedContent(origin, snapshotRoutes) {
  const [about, aboutPage, menus, catalog] = await Promise.all([
    read(origin, '/api/globals/about-page?depth=0&draft=false', 'json'),
    read(origin, '/about', 'html'),
    read(origin, '/api/globals/menu-settings?depth=0&draft=false', 'json'),
    read(origin, '/api/compare-pages?depth=0&limit=100&draft=false', 'json'),
  ])
  if (
    !about.story?.title ||
    normalize(aboutPage.querySelector('#about-title')?.textContent) !== normalize(about.story.title)
  ) {
    throw new Error('/about: published heading differs from Payload')
  }
  for (const person of (about.people ?? []).filter((person) => person.portraitSrc).slice(0, 4)) {
    // Match the same content-addressed fallback that ResponsivePicture renders.
    const expected = responsiveImages[person.portraitSrc]?.fallback ?? person.portraitSrc
    const found = [...aboutPage.querySelectorAll('#people img')].some(
      (img) => img.getAttribute('src') === expected && img.getAttribute('alt') === person.name,
    )
    if (!found) throw new Error(`/about: missing published portrait for ${person.name}`)
  }
  const navGroups = [
    [
      'header',
      (menus.header ?? [])
        .filter((group) => !group.hidden)
        .flatMap((group) => group.children ?? []),
    ],
    [
      'footer',
      (menus.footer ?? []).filter((group) => !group.hidden).flatMap((group) => group.links ?? []),
    ],
  ]
  for (const [selector, links] of navGroups) {
    const displayed = [...aboutPage.querySelectorAll(`${selector} a[href]`)]
    for (const link of links.filter((link) => !link.hidden && link.href.startsWith('/compare'))) {
      if (
        !displayed.some(
          (anchor) =>
            anchor.getAttribute('href') === link.href &&
            normalize(anchor.textContent) === normalize(link.label),
        )
      ) {
        throw new Error(`/about ${selector}: missing published link ${link.label}`)
      }
    }
  }
  for (let page = 1, batch = catalog; ; ) {
    for (const item of batch.docs) {
      const path = '/compare/' + encodeURIComponent(item.slug)
      if (!snapshotRoutes.includes(path)) throw new Error(`Snapshot manifest omits ${path}`)
      const doc = await read(origin, path, 'html')
      if (
        !normalize(doc.querySelector('main h1, .ed-detail-intro h1')?.textContent).includes(
          item.competitor,
        )
      ) {
        throw new Error(`${path}: published heading differs from Payload`)
      }
      const questions = [...doc.querySelectorAll('.ed-questions details summary')].map((el) =>
        normalize(el.textContent),
      )
      const wanted = (item.faqs ?? [])
        .filter((faq) => faq.question?.trim() && faq.answer?.trim())
        .map((faq) => normalize(faq.question))
      if (JSON.stringify(questions) !== JSON.stringify(wanted))
        throw new Error(`${path}: published FAQ differs from Payload`)
    }
    if (!batch.hasNextPage) break
    batch = await read(
      origin,
      `/api/compare-pages?depth=0&limit=100&draft=false&page=${++page}`,
      'json',
    )
  }
}
