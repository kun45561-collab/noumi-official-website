import { readFileSync, readdirSync } from 'node:fs'
import { buildSync } from 'esbuild'
import { homeRuntime } from './src/components/site/official/headlands/runtime'
import type { NextConfig } from 'next'
import { PHASE_DEVELOPMENT_SERVER, PHASE_PRODUCTION_BUILD } from 'next/constants'
import { withPayload } from '@payloadcms/next/withPayload'
import { renamedResources } from './src/lib/site/free-library-slugs'
import { prepareResourceSlugs } from './tooling/free-library-slugs'
import prototypeRoutes from './src/lib/site/prototype/routes.json'

// Keep the multi-megabyte resource records out of the routing bundle.
const resourceSlugs = new Set<string>()
const resourceEntries = ['free-library-catalog', 'proposal-edition'].flatMap((name) => {
  const rows: Array<{ title: string; slug: string; stage: string }> = JSON.parse(
    readFileSync('src/lib/site/' + name + '.json', 'utf8'),
  )
  const checked = prepareResourceSlugs(rows, resourceSlugs)
  for (const [index, row] of checked.entries()) {
    if (row.slug !== rows[index].slug) throw new Error('Missing Free Library slug: ' + row.title)
  }
  return rows.flatMap(({ slug, stage }) => [slug, stage])
})
const resourceRoutes = readdirSync('src/app/(frontend)/resources', { withFileTypes: true })
  .filter((entry) => entry.isDirectory() && !entry.name.startsWith('['))
  .map((entry) => entry.name)

const nextConfig: NextConfig = {
  env: {
    NOUMI_RESOURCE_ROUTES: JSON.stringify([...new Set([...resourceEntries, ...resourceRoutes])]),
  },
  experimental: { cpus: 3 },
  // 本地快速构建(build:quick)跳过类型检查以提速;不设 QUICK_BUILD 的生产/CI 构建保持完整检查。
  ...(process.env.QUICK_BUILD === 'true' ? { typescript: { ignoreBuildErrors: true } } : {}),
  // 重定向状态码由 middleware 控制为 301，避免 Next 内置 trailing slash 跳转返回 308。
  skipTrailingSlashRedirect: true,
  // 始终在 <head> 内同步输出完整 title/meta/canonical，避免 Next 16 流式 metadata
  // 让 OAI-SearchBot、GPTBot、PerplexityBot、Googlebot 及 R2 快照预热拿到空 <head>。
  htmlLimitedBots: /.*/,
  async headers() {
    const rules = ['local', 'staging'].includes(process.env.NEXT_PUBLIC_APP_ENV || '')
      ? [{ source: '/:path*', headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }] }]
      : []
    for (const source of ['/assets/home/headlands/:file*', '/assets/home/project-examples/:file*']) {
      rules.push({
        source,
        headers: [
          { key: 'Cache-Control', value: 'public, max-age=3600, stale-while-revalidate=86400' },
        ],
      })
    }
    rules.push({
      source: '/assets/home/headlands/models.json',
      headers: [{ key: 'Cache-Control', value: 'no-store' }],
    })
    // Short-lived previews only. Keep editable files and share URLs revalidated.
    rules.push({
      source: '/assets/free-library/:slug/:file(.*\\.webp)',
      headers: [{ key: 'Cache-Control', value: 'public, max-age=300, must-revalidate' }],
    })
    rules.push({
      source: '/assets/free-library/:slug/package/:file*',
      headers: [
        { key: 'Content-Disposition', value: 'attachment' },
        { key: 'X-Content-Type-Options', value: 'nosniff' },
        { key: 'Content-Security-Policy', value: "default-src 'none'; sandbox" },
        { key: 'X-Robots-Tag', value: 'noindex' },
      ],
    })
    return rules
  },
  async redirects() {
    return [
      // Redirect before rendering so old downloads, bookmarks and campaign parameters survive.
      ...Object.entries(renamedResources).flatMap(([old, slug]) => {
        const destination = '/resources/' + slug
        const from = '/assets/free-library/' + old + '/'
        const to = '/assets/free-library/' + slug + '/'
        return [
          { source: '/resources/' + old, destination, statusCode: 301 },
          { source: '/resources/' + old + '/', destination, statusCode: 301 },
          { source: from + old + '.:ext', destination: to + slug + '.:ext', statusCode: 301 },
          { source: from + ':file*', destination: to + ':file*', statusCode: 301 },
        ]
      }),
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
  webpack: (webpackConfig) => {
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

const config = withPayload(nextConfig, { devBundleServerPackages: false })
const siteHeaders = config.headers

// Payload asks Chromium to repeat the first navigation to learn the color scheme.
// The public homepage and library render the same HTML in either theme. Leave
// Accept-CH and the admin hint intact without repeating these navigations.
if (siteHeaders) {
  config.headers = async () =>
    (await siteHeaders()).flatMap((rule) => {
      if (rule.source !== '/:path*') return [rule]
      const critical = rule.headers.filter(
        ({ key, value }) =>
          key.toLowerCase() === 'critical-ch' &&
          value.toLowerCase() === 'sec-ch-prefers-color-scheme',
      )
      if (!critical.length) return [rule]
      return [
        { ...rule, headers: rule.headers.filter((header) => !critical.includes(header)) },
        { ...rule, source: '/((?!resources(?:/|$)).+)', headers: critical },
      ]
    })
}

export default function loadConfig(phase: string) {
  // Generate the early interactive workspace before Next inventories static files.
  if (phase === PHASE_DEVELOPMENT_SERVER || phase === PHASE_PRODUCTION_BUILD) {
    buildSync({
      entryPoints: ['./src/components/site/official/headlands/start-home.js'],
      bundle: true,
      minify: true,
      format: 'iife',
      platform: 'browser',
      target: 'es2022',
      outfile: './public' + homeRuntime,
    })
  }
  return config
}
