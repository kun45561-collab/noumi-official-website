/**
 * 旧产品深链接在官网域名上的临时承接。
 * 只处理生产官网域名；staging/Preview 仍按各自环境处理。
 */
export const LIGHT_SYSTEMS_PATH_PREFIX = '/light-systems'
const PRODUCTION_SITE_HOSTNAMES = new Set(['noumi.ai', 'www.noumi.ai'])
const PRODUCT_APP_ORIGIN = 'https://app.noumi.ai'

/**
 * 判断路径是否属于旧 Light Systems 产品深链接。
 * @param pathname 请求路径
 * @returns 是否命中 `/light-systems` 或其子路径
 */
export function isLightSystemsPath(pathname: string): boolean {
  return (
    pathname === LIGHT_SYSTEMS_PATH_PREFIX || pathname.startsWith(`${LIGHT_SYSTEMS_PATH_PREFIX}/`)
  )
}

/**
 * 构造旧产品深链接到 app.noumi.ai 的临时跳转目标。
 * 只匹配生产官网域名；hash 由浏览器在 307 后保留，服务端无法读取。
 * @param hostname 请求主机名
 * @param pathname 请求路径
 * @param search 请求 query（含 `?`）
 * @returns 跳转目标；非生产官网或非 Light Systems 路径返回 null
 */
export function lightSystemsRedirectTarget(
  hostname: string,
  pathname: string,
  search: string,
): URL | null {
  if (!PRODUCTION_SITE_HOSTNAMES.has(hostname) || !isLightSystemsPath(pathname)) return null
  const target = new URL(PRODUCT_APP_ORIGIN)
  target.pathname = pathname
  target.search = search
  return target
}
