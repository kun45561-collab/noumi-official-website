/**
 * Returns globally unique inline SVG HTML for a brand logo so hidden desktop/mobile/dropdown
 * instances never collide on <linearGradient id="..."> / url(#...).
 */
export function scopePluginLogo(raw: string, uidPrefix: string): string {
  if (!raw || !raw.includes('url(#')) return raw
  const ids = Array.from(new Set(Array.from(raw.matchAll(/\bid="([^"]+)"/g), (m) => m[1])))
  const safePrefix = uidPrefix.replace(/[^a-zA-Z0-9_]/g, '')
  for (const id of ids) {
    raw = raw.replaceAll(`id="${id}"`, `id="${safePrefix}_${id}"`)
    raw = raw.replaceAll(`url(#${id})`, `url(#${safePrefix}_${id})`)
  }
  return raw
}
