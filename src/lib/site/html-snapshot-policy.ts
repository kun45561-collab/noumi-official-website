import { PLUGINS_PATH } from './plugin-navigation'

// A streamed fallback can have a title and a 200 status before the plugin content arrives.
export function hasCompletePluginContent(
  html: string,
  head = /<head\b[^>]*>([\s\S]*?)<\/head>/i.exec(html)?.[1] ?? '',
): boolean {
  if (
    !html.includes('</html>') ||
    html.includes('Loading page content') ||
    html.includes('$RC(') ||
    /<div\s+hidden\b[^>]*\bid=["']S:/i.test(html)
  )
    return false

  const required = new Set(['description', 'robots', 'og:title', 'og:image'])
  let canonical = false
  for (const [tag] of head.matchAll(/<(?:meta|link)\b[^>]*>/gi)) {
    if (/^<link/i.test(tag)) {
      if (/\srel=["']canonical["']/i.test(tag) && /\shref=["']\S+?["']/i.test(tag)) canonical = true
    } else {
      const name = tag.match(/\s(?:name|property)=["']([^"']+)["']/i)?.[1]
      if (name && /\scontent=["']\s*[^"'\s]/i.test(tag)) required.delete(name.toLowerCase())
    }
  }
  if (!canonical || required.size) return false
  const main = /<main\b[^>]*>([\s\S]*?)<\/main>/i.exec(html)?.[1]
  const title = main?.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/i)?.[1]
  return !!title && /\S/.test(title.replace(/<[^>]+>|&nbsp;|&#160;/gi, ''))
}

/**
 * Verify that an HTML response is a complete, indexable public page before
 * storing it in or replaying it from the R2 HTML snapshot cache.
 *
 * Rejects:
 * - Error/non-public pages carrying `<meta name="robots|googlebot" content="...noindex...">`
 * - Streaming route-loading skeletons (`class="...route-loading..."`)
 * - Full HTML documents whose `<head>` is missing a non-empty `<title>` (streamed metadata)
 */
export function allowsHtmlSnapshot(html: string, pathname = ''): boolean {
  const pluginPage = pathname === PLUGINS_PATH || pathname.startsWith(PLUGINS_PATH + '/')

  for (const match of html.matchAll(/<meta\b[^>]*>/gi)) {
    const tag = match[0]
    const name = tag.match(/\bname\s*=\s*["']([^"']+)["']/i)?.[1].toLowerCase()
    const content = tag.match(/\bcontent\s*=\s*["']([^"']*)["']/i)?.[1]
    if (
      (name === 'robots' || name === 'googlebot') &&
      (/\bnoindex\b/i.test(content || '') || (pluginPage && /\bnone\b/i.test(content || '')))
    )
      return false
  }

  if (/\bclass\s*=\s*["'][^"']*\broute-loading\b/i.test(html)) {
    return false
  }

  const headMatch = html.match(/<head\b[^>]*>([\s\S]*?)<\/head>/i)
  if (headMatch && !/<title\b[^>]*>\s*[^<\s][\s\S]*?<\/title>/i.test(headMatch[1])) {
    return false
  }

  return !pluginPage || (!!headMatch && hasCompletePluginContent(html, headMatch[1]))
}
