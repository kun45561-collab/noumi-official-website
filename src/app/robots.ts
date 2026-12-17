import type { MetadataRoute } from 'next'

import { OFFICIAL_SITE_URL } from '@/lib/site/official-site'

/** robots 依赖 Payload 运行时数据，避免在构建期访问占位 D1 绑定 */
export const dynamic = 'force-dynamic'

/**
 * 生产环境屏蔽后台、预览、分析代理等无索引价值的路径。
 * 静态资源（/assets/、/_next/、字体和图片）必须保持可抓取，Googlebot 需要它们渲染页面和索引图片。
 */
const PRODUCTION_DISALLOW = ['/admin', '/preview', '/ingest', '/app-version.json']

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
