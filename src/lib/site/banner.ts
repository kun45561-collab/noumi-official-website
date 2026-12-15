import type { Banner } from '@/payload-types'

export const bannerPalette = ['#242033', '#5638b4', '#e8e2ff', '#c7f1e0', '#ffd6b7']
export const isBannerColor = (value: string) => /^#[0-9a-f]{6}$/i.test(value)

export function bannerStyle(value?: string | null) {
  const backgroundColor = value && isBannerColor(value) ? value : bannerPalette[0]
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(backgroundColor.slice(i, i + 2), 16) / 255
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  const l = 0.2126 * r + 0.7152 * g + 0.0722 * b
  const white = 1.05 / (l + 0.05)
  const black = (l + 0.05) / 0.05
  return {
    backgroundColor,
    color: white >= black ? '#fff' : '#000',
    contrast: Math.max(black, white),
  }
}

export function validBannerHref(href: string) {
  if (/[\s\\\u0000-\u001f\u007f]/.test(href)) return false
  if (/^\/(?!\/)/.test(href)) return true
  if (!/^https:\/\/[^/]/i.test(href)) return false
  try {
    const url = new URL(href)
    return Boolean(url.hostname && !url.username && !url.password)
  } catch {
    return false
  }
}

export const bannerPaths = (value?: string | null) =>
  (value || '')
    .split(/[\n,]/)
    .map((p) => p.trim())
    .filter(Boolean)

export function validBannerPaths(value?: string | null) {
  const paths = bannerPaths(value)
  return (
    paths.length > 0 &&
    paths.every(
      (p) =>
        /^\/(?!\/)[^\s?#\\*]*(?:\/\*)?$/.test(p) &&
        !p.includes('//') &&
        !/(?:^|\/)\.\.?(?:\/|$)/.test(p),
    )
  )
}

export type PublicBanner = Pick<
  Banner,
  | 'id'
  | 'createdAt'
  | 'message'
  | 'mobileMessage'
  | 'cta'
  | 'href'
  | 'color'
  | 'dismissible'
  | 'scope'
  | 'paths'
  | 'endsAt'
>
export type BannerFeed = { items: PublicBanner[]; generatedAt: number; nextAt: number | null }

export function matchesBanner(banner: PublicBanner, pathname: string, now: number) {
  if (!banner.message?.trim() || (banner.endsAt && Date.parse(banner.endsAt) <= now)) return false
  if (banner.href && !validBannerHref(banner.href)) return false
  const path = pathname.replace(/\/+$/, '') || '/'
  if (banner.scope === 'home') return path === '/'
  if (banner.scope === 'paths')
    return bannerPaths(banner.paths).some((p) => {
      const prefix = p.endsWith('/*')
      const route = p.replace(/\/\*?$/, '') || '/'
      return path === route || (prefix && path.startsWith(route + '/'))
    })
  return banner.scope === 'all'
}

export function bannerStatus(row: Partial<Banner>, now: number) {
  if (row._status !== 'published') return '草稿'
  if (!row.enabled) return '已停用'
  if (row.endsAt && Date.parse(row.endsAt) <= now) return '已结束'
  if (row.startsAt && Date.parse(row.startsAt) > now) return '待上线'
  return '展示中'
}
