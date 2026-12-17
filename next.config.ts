import type { NextConfig } from 'next'
import { withPayload } from '@payloadcms/next/withPayload'
import prototypeRoutes from './src/lib/site/prototype/routes.json'

const nextConfig: NextConfig = {
  experimental: { cpus: 3 },
  // 本地快速构建(build:quick)跳过类型检查以提速;不设 QUICK_BUILD 的生产/CI 构建保持完整检查。
  ...(process.env.QUICK_BUILD === 'true' ? { typescript: { ignoreBuildErrors: true } } : {}),
  // 重定向状态码由 middleware 控制为 301，避免 Next 内置 trailing slash 跳转返回 308。
  skipTrailingSlashRedirect: true,
  // 始终在 <head> 内同步输出完整 title/meta/canonical，避免 Next 16 流式 metadata
  // 让 OAI-SearchBot、GPTBot、PerplexityBot、Googlebot 及 R2 快照预热拿到空 <head>。
  htmlLimitedBots: /.*/,
  async headers() {
    return ['local', 'staging'].includes(process.env.NEXT_PUBLIC_APP_ENV || '')
      ? [{ source: '/:path*', headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }] }]
      : []
  },
  async redirects() {
    return [
      { source: '/design-preview/compare-v3', destination: '/compare', statusCode: 301 },
      { source: '/design-preview/compare-v3/index.html', destination: '/compare', statusCode: 301 },
      {
        source: '/design-preview/compare-v3/chatgpt.html',
        destination: '/compare/noumi-vs-chatgpt',
        statusCode: 301,
      },
      { source: '/compare-pages/index.html', destination: '/compare', statusCode: 301 },
      {
        source: '/compare-pages/chatgpt.html',
        destination: '/compare/noumi-vs-chatgpt',
        statusCode: 301,
      },
      ...Object.entries(prototypeRoutes).map(([file, destination]) => ({
        source: '/' + file,
        destination,
        statusCode: 301,
      })),
    ]
  },
  images: {
    localPatterns: [
      {
        pathname: '/api/media/file/**',
      },
    ],
  },
  // Packages with Cloudflare Workers (workerd) specific code
  // Read more: https://opennext.js.org/cloudflare/howtos/workerd
  serverExternalPackages: [
    'jose',
    'pg-cloudflare',
    // Payload 的 D1 适配器会间接触发 drizzle-kit/api；Next 16 打包后会导致 OpenNext 二次构建解析失败
    '@payloadcms/db-d1-sqlite',
  ],
  webpack: (webpackConfig: any) => {
    webpackConfig.module.rules.push({
      test: /(?:[/\\]assets[/\\]fonts[/\\]fonts|blog-shared|use-cases[/\\]gallery)\.css$/,
      enforce: 'pre',
      use: [require.resolve('./tooling/inline-latin-fonts.mjs')],
    })
    webpackConfig.resolve.extensionAlias = {
      '.cjs': ['.cts', '.cjs'],
      '.js': ['.ts', '.tsx', '.js', '.jsx'],
      '.mjs': ['.mts', '.mjs'],
    }

    return webpackConfig
  },
}

export default withPayload(nextConfig, { devBundleServerPackages: false })
