/** 带 `.html` 后缀时仍需保留的路径前缀：这些位置可能真实存在静态资源。 */
const HTML_SUFFIX_EXCLUDED_PREFIXES = [
  '/api',
  '/admin',
  '/_next',
  '/assets',
  '/cdn-cgi',
  '/compare-pages/assets',
  '/recordings',
]

/**
 * 判断路径是否位于必须保留静态文件的前缀下。
 * @param pathname 去掉 `.html` 后的路径
 * @returns 是否跳过页面级重定向
 */
function isExcludedPath(pathname: string): boolean {
  return HTML_SUFFIX_EXCLUDED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  )
}

/**
 * 计算 `{path}.html` 应 301 到的页面路径。
 * 只做安全的路径推导，目标是否存在由调用方验证；非页面资源保持原样。
 * @param method 请求方法
 * @param pathname 请求路径
 * @returns 去掉后缀的页面路径；不适用时返回 null
 */
export function htmlSuffixRedirectPath(method: string, pathname: string): null | string {
  if (method !== 'GET' && method !== 'HEAD') {
    return null
  }

  const match = /^(.*)\.html$/i.exec(pathname)
  if (!match) {
    return null
  }

  const base = match[1]
  if (!base) {
    return null
  }

  if (base === '/' || base === '/index') {
    return '/'
  }

  if (isExcludedPath(base)) {
    return null
  }

  const lastSegment = base.slice(base.lastIndexOf('/') + 1)
  // 去掉后缀后仍带扩展名的路径按静态文件处理，避免把资源请求跳到页面。
  if (!lastSegment || lastSegment.includes('.')) {
    return null
  }

  return base
}
