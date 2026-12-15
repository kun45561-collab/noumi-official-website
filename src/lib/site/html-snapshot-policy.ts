/**
 * Verify that an HTML response is a complete, indexable public page before
 * storing it in or replaying it from the R2 HTML snapshot cache.
 *
 * Rejects:
 * - Error/non-public pages carrying `<meta name="robots|googlebot" content="...noindex...">`
 * - Streaming route-loading skeletons (`class="...route-loading..."`)
 * - Full HTML documents whose `<head>` is missing a non-empty `<title>` (streamed metadata)
 */
export function allowsHtmlSnapshot(html: string): boolean {
  for (const match of html.matchAll(/<meta\b[^>]*>/gi)) {
    const tag = match[0]
    const name = tag.match(/\bname\s*=\s*["']([^"']+)["']/i)?.[1].toLowerCase()
    const content = tag.match(/\bcontent\s*=\s*["']([^"']*)["']/i)?.[1]
    if ((name === 'robots' || name === 'googlebot') && /\bnoindex\b/i.test(content || ''))
      return false
  }

  if (/\bclass\s*=\s*["'][^"']*\broute-loading\b/i.test(html)) {
    return false
  }

  const headMatch = html.match(/<head\b[^>]*>([\s\S]*?)<\/head>/i)
  if (headMatch && !/<title\b[^>]*>\s*[^<\s][\s\S]*?<\/title>/i.test(headMatch[1])) {
    return false
  }

  return true
}
