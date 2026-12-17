import { retiredUseCaseResponse } from '@/lib/site/retired-use-case'
import type { NextRequest } from 'next/server'
import { NextResponse } from 'next/server'

import { htmlSuffixRedirectPath } from '@/lib/site/html-suffix'
import { legacyPageRedirectPath } from '@/lib/site/legacy-redirects'
import { lightSystemsRedirectTarget } from '@/lib/site/product-deep-links'
import { getCanonicalRedirectPath } from '@/lib/site/url'

/** 内部探测头：存在性检查时跳过 `.html` 重定向，避免自请求递归。 */
const HTML_SUFFIX_PROBE_HEADER = 'x-noumi-html-suffix-probe'

/**
 * 统一前台页面 URL：带 trailing slash 的页面永久重定向到首选无 slash 版本。
 * @param request 当前请求
 * @returns 继续处理或 301 重定向响应
 */
export async function middleware(request: NextRequest) {
  const lightSystemsTarget = lightSystemsRedirectTarget(
    request.nextUrl.hostname,
    request.nextUrl.pathname,
    request.nextUrl.search,
  )
  if (lightSystemsTarget) return NextResponse.redirect(lightSystemsTarget, 307)

  const gone = retiredUseCaseResponse(request.method, request.nextUrl.pathname)
  if (gone) return gone

  const legacyTarget = legacyPageRedirectPath(request.nextUrl.pathname)
  if (legacyTarget && ['GET', 'HEAD'].includes(request.method)) {
    const target = new URL(request.url)
    target.pathname = legacyTarget
    return NextResponse.redirect(target, 301)
  }

  const htmlTarget = htmlSuffixRedirectPath(request.method, request.nextUrl.pathname)
  if (htmlTarget && !request.headers.has(HTML_SUFFIX_PROBE_HEADER)) {
    const target = new URL(request.url)
    target.pathname = htmlTarget
    try {
      // 只有去掉后缀后的页面真实存在才跳转；不存在的 `.html` 保持 404。
      // routing 标记与生产 Worker 一致：探测不再触发托管重定向查询。
      const probe = await fetch(target, {
        cache: 'no-store',
        headers: { [HTML_SUFFIX_PROBE_HEADER]: '1', 'x-noumi-routing-checked': '1' },
        method: 'HEAD',
        redirect: 'manual',
        signal: AbortSignal.timeout(5000),
      })
      await probe.body?.cancel()
      if (probe.status < 400) return NextResponse.redirect(target, 301)
    } catch (error) {
      console.error('HTML suffix redirect probe failed', error)
    }
  }

  const redirectPathname = getCanonicalRedirectPath({
    method: request.method,
    pathname: request.nextUrl.pathname,
  })

  if (!redirectPathname) {
    // Production Worker resolves D1 rules before HTML snapshots. Next local mode uses the same resolver via API.
    if (
      !request.headers.has('x-noumi-routing-checked') &&
      ['GET', 'HEAD'].includes(request.method)
    ) {
      try {
        const endpoint = new URL('/api/site/redirect', request.url)
        endpoint.searchParams.set('path', request.nextUrl.pathname)
        const response = await fetch(endpoint, {
          cache: 'no-store',
          signal: AbortSignal.timeout(5000),
        })
        if (response.ok) {
          const rule = (await response.json()) as { target: string; type: string } | null
          if (
            rule?.target?.startsWith('/') &&
            !rule.target.startsWith('//') &&
            ['301', '302'].includes(rule.type)
          ) {
            const target = new URL(request.url)
            target.pathname = rule.target
            return NextResponse.redirect(target, Number(rule.type))
          }
        }
      } catch (error) {
        console.error('Managed redirect lookup failed', error)
      }
    }
    const headers = new Headers(request.headers)
    headers.set('x-noumi-pathname', request.nextUrl.pathname)
    return NextResponse.next({ request: { headers } })
  }

  const url = new URL(request.url)
  url.pathname = redirectPathname

  return NextResponse.redirect(url.toString(), 301)
}

export const config = {
  matcher: ['/((?!api|admin|_next|assets).*)'],
}
