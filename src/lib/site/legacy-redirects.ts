/**
 * 旧官网与改名页面的固定 301。
 * 来源：GSC「未编入索引」整改（赵科 2026-12-14），目标页面均已存在。
 * 放在代码里而不是 CMS，避免依赖迁移/发布状态才能生效。
 */
const LEGACY_PAGE_REDIRECTS: Record<string, string> = {
  '/blog/ai-writing-assistant': '/blog/how-to-use-ai-writing-assistant',
  '/blog/ai-in-project-management': '/blog/how-to-use-ai-in-project-management',
  '/features/intent-alignment': '/features',
  '/resources/blog.html': '/blog',
  '/company/pricing.html': '/pricing',
}

/**
 * 解析旧路径的固定 301 目标。
 * @param pathname 请求路径
 * @returns 目标页面路径；无匹配时返回 null
 */
export function legacyPageRedirectPath(pathname: string): null | string {
  const normalized = pathname.replace(/\/+$/, '') || '/'

  return LEGACY_PAGE_REDIRECTS[normalized] ?? null
}
