// Keep retired paths out of cached CMS navigation and serve Gone before HTML snapshots.
export const RETIRED_USE_CASE = 'product-manager'

export function retiredUseCaseResponse(method: string, pathname: string): Response | null {
  if (method !== 'GET' && method !== 'HEAD') return null
  const path = pathname
    .toLowerCase()
    .replace(/\/+$/, '')
    .replace(/\.html$/, '')
  if (path !== '/use-cases/' + RETIRED_USE_CASE) return null
  return new Response(method === 'HEAD' ? null : 'This use case has been removed.\n', {
    status: 410,
    headers: { 'Content-Type': 'text/plain; charset=utf-8', 'X-Robots-Tag': 'noindex' },
  })
}

/** Both CMS text feeds contain a page section and the full feed also lists its URL. */
export function withoutRetiredUseCase(text: string): string {
  const path = '/use-cases/' + RETIRED_USE_CASE
  return text
    .split(/(?=^#{1,3} )/m)
    .filter((section) => !(section.startsWith('### Product Manager\n') && section.includes(path)))
    .join('')
    .split('\n')
    .filter((line) => !line.includes(path))
    .join('\n')
    .trim()
}
