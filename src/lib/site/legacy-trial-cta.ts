import { OFFICIAL_PRODUCT_AUTH_TARGET_PATH, OFFICIAL_PRODUCT_AUTH_URL } from './official-site'

const placements = new Map([
  ['btn-fill', 'hero'],
  ['nav-cta', 'header'],
  ['cta-band-btn', 'cta_band'],
  ['btn-cream', 'cta_band'],
])

export function trialCta(surface: 'feature' | 'use_case', placement: string): string {
  const authUrl = OFFICIAL_PRODUCT_AUTH_URL.replaceAll('&', '&amp;').replaceAll('"', '&quot;')
  return `<a class="noumi-modern-cta" href="${authUrl}" data-analytics-cta-id="${surface}_${placement}_try_free" data-analytics-event="official_cta_clicked" data-analytics-placement="${placement}" data-analytics-target-path="${OFFICIAL_PRODUCT_AUTH_TARGET_PATH}">Try Noumi Free</a>`
}

// These CMS templates predate the shared site chrome. Normalize their buttons after
// reading the page so cached HTML and drafts use the same product link.
export function replaceLegacyTrialCtas(html: string, surface: 'feature' | 'use_case'): string {
  return html.replace(/<a\s+([^>]+)>[^<]*<\/a>/gi, (link, attributes: string) => {
    const href = attributes.match(/(?:^|\s)href\s*=\s*(["'])(.*?)\1/i)?.[2]?.trim()
    if (
      !href ||
      !/^(?:\.\.?\/|\/|https?:\/\/(?:www\.)?noumi\.ai\/)?invite(?:\.html)?\/?$/i.test(href)
    ) {
      return link
    }

    const classes = attributes.match(/(?:^|\s)class\s*=\s*(["'])(.*?)\1/i)?.[2]?.split(/\s+/) ?? []
    const placement = classes.map((name) => placements.get(name)).find(Boolean)
    if (!placement) return link

    return trialCta(surface, placement)
  })
}
