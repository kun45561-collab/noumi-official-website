import type { MetadataRoute } from 'next'

import { OFFICIAL_SITE_URL } from '@/lib/site/official-site'

/** robots 依赖 Payload 运行时数据，避免在构建期访问占位 D1 绑定 */
export const dynamic = 'force-dynamic'

/** 生产环境屏蔽资源文件抓取；favicon、/_next/ 与页面路径必须保持可抓取。 */
const PRODUCTION_DISALLOW = ['/assets/', '/compare-pages/assets/', '/*.woff2$', '/app-version.json']

/**
 * 生成 robots.txt
 * @returns robots 配置
 */
export default async function robots(): Promise<MetadataRoute.Robots> {
  if (
    process.env.NEXT_PUBLIC_APP_ENV === 'local' ||
    process.env.NEXT_PUBLIC_APP_ENV === 'staging'
  ) {
    return { rules: { userAgent: '*', disallow: '/' } }
  }
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: PRODUCTION_DISALLOW,
    },
    sitemap: `${OFFICIAL_SITE_URL}/sitemap.xml`,
    host: OFFICIAL_SITE_URL,
  }
}
