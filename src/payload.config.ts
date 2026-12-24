import fs from 'fs'
import path from 'path'
import { sqliteD1Adapter } from '@payloadcms/db-d1-sqlite'
import { lexicalEditor } from '@payloadcms/richtext-lexical'
import { redirectsPlugin } from '@payloadcms/plugin-redirects'
import { seoPlugin } from '@payloadcms/plugin-seo'
import { OverviewField } from '@payloadcms/plugin-seo/fields'
import type { Field } from 'payload'
import { buildConfig } from 'payload'
import { fileURLToPath } from 'url'
import { CloudflareContext, getCloudflareContext } from '@opennextjs/cloudflare'
import type { GetPlatformProxyOptions } from 'wrangler'
import { r2Storage } from '@payloadcms/storage-r2'
import { en as enTranslations } from '@payloadcms/translations/languages/en'
import { zh as zhTranslations } from '@payloadcms/translations/languages/zh'

import { addBlogStructuredData } from './fields/blogStructuredData'
import { Banners } from './collections/Banners'
import { SeoConfigs } from './collections/SeoConfigs'
import { MenuSettings } from './globals/MenuSettings'
import { validateRedirect } from './collections/redirectOverrides'
import { contentCreateAccess, contentUpdateAccess } from './access/cms'
import { contentDocumentReadAccess, PUBLIC_COLLECTION_VERSIONS } from './lib/site/publishing'
import { Users } from './collections/Users'
import { McpApiKeys } from './collections/McpApiKeys'
import { Media } from './collections/Media'
import { WhatsNew } from './collections/WhatsNew'
import { BlogPosts } from './collections/BlogPosts'
import { FeaturePages } from './collections/FeaturePages'
import { ComparePages } from './collections/ComparePages'
import { UseCaseLibraryEntries } from './collections/UseCaseLibraryEntries'
import { FriendlyLinks } from './collections/FriendlyLinks'
import { UseCasePages } from './collections/UseCasePages'
import { FaqItems } from './collections/FaqItems'
import { LibrarySubscriptions } from './collections/LibrarySubscriptions'
import { InviteRequests } from './collections/InviteRequests'
import { AboutPage } from './globals/AboutPage'
import { localR2Bucket } from './lib/site/local-r2'
import { FaqPage } from './globals/FaqPage'
import { PricingPage } from './globals/PricingPage'
import { FeaturesPage } from './globals/FeaturesPage'
import { PrivacyPage } from './globals/PrivacyPage'
import { SiteSettings } from './globals/SiteSettings'
import { LlmsTxt } from './globals/LlmsTxt'
import { TermsPage } from './globals/TermsPage'
import { UseCasesPage } from './globals/UseCasesPage'
import {
  buildLivePreviewURL,
  ENABLE_PAYLOAD_LIVE_PREVIEW,
  LIVE_PREVIEW_COLLECTIONS,
  LIVE_PREVIEW_GLOBALS,
} from './lib/site/publishing'
import {
  withOfficialSnapshotCollectionHooks,
  withOfficialSnapshotGlobalHooks,
} from './lib/site/official-snapshot-hooks'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)
const realpath = (value: string) => (fs.existsSync(value) ? fs.realpathSync(value) : undefined)

/** 是否正在通过 Payload CLI 执行命令 */
const isCLI = process.argv.some((value) =>
  realpath(value)?.endsWith(path.join('payload', 'bin.js')),
)
/** 是否是 Next.js 生产构建阶段 */
const isNextBuild =
  process.env.NEXT_PHASE === 'phase-production-build' ||
  process.env.npm_lifecycle_event === 'build' ||
  (process.argv.some((value) =>
    realpath(value)?.endsWith(path.join('next', 'dist', 'bin', 'next')),
  ) &&
    process.argv.includes('build'))
/** 是否为生产环境 */
const isProduction = process.env.NODE_ENV === 'production'
/** redirects 插件可引用的内部集合 */
const redirectTargetCollections: string[] = [BlogPosts.slug, FeaturePages.slug, UseCasePages.slug]
/** SEO 插件预览 URL 的兜底站点地址 */
const defaultSeoSiteUrl = 'https://noumi.ai'
/** SEO 插件 Meta Description 的推荐字符范围。 */
const seoMetaDescriptionLength = {
  minLength: 140,
  maxLength: 160,
} as const

/**
 * 清洗 Payload 文档中的文本值
 * @param value 原始字段值
 * @returns 非空文本
 */
function normalizePayloadText(value: unknown): string | undefined {
  const text = typeof value === 'string' ? value.trim() : ''

  return text ? text : undefined
}

/**
 * 从文档对象中读取嵌套文本
 * @param doc Payload 文档
 * @param path 字段路径
 * @returns 非空文本
 */
function readPayloadText(doc: unknown, path: string[]): string | undefined {
  let current: unknown = doc

  for (const key of path) {
    if (!current || typeof current !== 'object') {
      return undefined
    }

    current = (current as Record<string, unknown>)[key]
  }

  return normalizePayloadText(current)
}

/**
 * 为 SEO 插件生成更贴近页面内容的标题
 * @param doc Payload 文档
 * @param collectionSlug 当前集合 slug
 * @returns SEO 标题
 */
function generateSeoTitle(doc: unknown, collectionSlug?: string): string {
  const siteName = readPayloadText(doc, ['siteName'])
  const title =
    siteName ??
    readPayloadText(doc, ['title']) ??
    readPayloadText(doc, ['hero', 'title']) ??
    readPayloadText(doc, ['navigationLabel']) ??
    readPayloadText(doc, ['htmlCardTitle']) ??
    readPayloadText(doc, ['slug'])

  if (!title) {
    return 'Noumi'
  }

  // 站点设置本身已经代表品牌名，集合页面则拼接品牌后缀。
  return collectionSlug ? `${title} | Noumi` : title
}

/**
 * 为 SEO 插件生成页面描述
 * @param doc Payload 文档
 * @returns SEO 描述
 */
function generateSeoDescription(doc: unknown): string {
  return (
    readPayloadText(doc, ['defaultDescription']) ??
    readPayloadText(doc, ['hero', 'description']) ??
    readPayloadText(doc, ['summary']) ??
    readPayloadText(doc, ['excerpt']) ??
    readPayloadText(doc, ['lead']) ??
    readPayloadText(doc, ['htmlCardDescription']) ??
    ''
  )
}

/**
 * 为 SEO 插件预览生成页面 URL
 * @param doc Payload 文档
 * @param collectionSlug 当前集合 slug
 * @returns 页面完整 URL
 */
function generateSeoURL(doc: unknown, collectionSlug?: string): string {
  const siteUrl = readPayloadText(doc, ['siteUrl']) ?? defaultSeoSiteUrl
  const slug = readPayloadText(doc, ['slug'])
  const pathname =
    collectionSlug === BlogPosts.slug && slug
      ? `/blog/${slug}`
      : collectionSlug === FeaturePages.slug && slug
        ? `/features/${slug}`
        : collectionSlug === UseCasePages.slug && slug
          ? `/use-cases/${slug}`
          : '/'

  return collectionSlug ? new URL(pathname, siteUrl).toString() : siteUrl
}

/**
 * 覆盖 SEO 插件默认字段配置
 * @param defaultFields 插件默认提供的 SEO 字段
 * @returns 调整后的 SEO 字段
 */
function getSeoFields(defaultFields: Field[]): Field[] {
  return defaultFields.map((field) => {
    if ('name' in field && field.name === 'description' && field.type === 'textarea') {
      return {
        ...field,
        minLength: seoMetaDescriptionLength.minLength,
        maxLength: seoMetaDescriptionLength.maxLength,
      }
    }

    if ('name' in field && field.name === 'overview' && field.type === 'ui') {
      return OverviewField({ descriptionOverrides: seoMetaDescriptionLength })
    }

    return field
  })
}

/**
 * 创建结构化日志方法
 * @param level 日志等级
 * @param fn 底层输出函数
 * @returns Payload 兼容的日志输出函数
 */
const createLog =
  (level: string, fn: typeof console.log) => (objOrMsg: object | string, msg?: string) => {
    if (typeof objOrMsg === 'string') {
      fn(JSON.stringify({ level, msg: objOrMsg }))
    } else {
      fn(JSON.stringify({ level, ...objOrMsg, msg: msg ?? (objOrMsg as { msg?: string }).msg }))
    }
  }

const cloudflareLogger = {
  level: process.env.PAYLOAD_LOG_LEVEL || 'info',
  trace: createLog('trace', console.debug),
  debug: createLog('debug', console.debug),
  info: createLog('info', console.log),
  warn: createLog('warn', console.warn),
  error: createLog('error', console.error),
  fatal: createLog('fatal', console.error),
  silent: () => {},
} as any // Use PayloadLogger type when it's exported

const cloudflare = await getCloudflareContextForPayload()
const payloadSecret = getPayloadSecret(cloudflare)

/**
 * 为 redirects 插件生成兼容当前项目阶段的字段配置
 * @param defaultFields 插件默认提供的字段
 * @returns 适配当前站点的跳转字段列表
 */
function getRedirectFields(defaultFields: Field[]): Field[] {
  // 若后续再次缩减页面集合，这里仍保留兜底逻辑，避免 relationship 字段出现空 relationTo
  if (redirectTargetCollections.length > 0) {
    return defaultFields
  }

  return defaultFields.map((field) => {
    if (field.type !== 'group' || !('name' in field) || field.name !== 'to') {
      return field
    }

    return {
      ...field,
      fields: [
        {
          name: 'type',
          type: 'radio',
          label: 'To URL Type',
          defaultValue: 'custom',
          options: [{ label: 'Custom URL', value: 'custom' }],
          required: true,
          admin: {
            layout: 'horizontal',
            readOnly: true,
          },
        },
        {
          name: 'url',
          type: 'text',
          label: 'Custom URL',
          required: true,
        },
      ],
    }
  })
}

/**
 * 解析 Payload 运行所需密钥
 * 构建阶段允许占位值通过静态收集；真正运行时仍要求提供真实密钥。
 * @param cloudflare Cloudflare 运行时上下文
 * @returns 可用于初始化 Payload 的密钥
 */
function getPayloadSecret(cloudflare: CloudflareContext): string {
  const cloudflarePayloadSecret = (
    cloudflare.env as CloudflareContext['env'] & { PAYLOAD_SECRET?: string }
  ).PAYLOAD_SECRET

  if (process.env.PAYLOAD_SECRET) {
    return process.env.PAYLOAD_SECRET
  }

  if (cloudflarePayloadSecret) {
    return cloudflarePayloadSecret
  }

  // Cloudflare 构建阶段尚未注入运行时 secret，此处使用占位值避免 next build 失败
  if (isNextBuild) {
    return 'noumi-build-secret'
  }

  if (!isProduction) {
    return 'noumi-local-dev-secret'
  }

  throw new Error('Missing PAYLOAD_SECRET in production environment.')
}

/**
 * 从 Wrangler 侧获取 Cloudflare 上下文。
 * @returns Cloudflare 运行时上下文
 */
async function getCloudflareContextFromWrangler(): Promise<CloudflareContext> {
  // 本地开发：Next.js dev 会对 payload.config 做多次模块实例化，且路由层的
  // getCloudflareContext({async:true}) 在全局上下文缺失时也会兜底启动 platform proxy。
  // 每次 getPlatformProxy 都会拉起一个 Miniflare，多个实例抢占同一端口导致
  // EADDRINUSE 崩溃循环。这里用 opennext 的全局 symbol 做进程级单例（Promise 槽位，
  // 并发竞态安全），使 payload.config 与路由层共享同一个 proxy。
  const cloudflareContextSymbol = Symbol.for('__cloudflare-context__')
  const globalScope = globalThis as Record<PropertyKey, unknown>
  if (globalScope[cloudflareContextSymbol]) {
    return globalScope[cloudflareContextSymbol] as Promise<CloudflareContext>
  }
  const proxyPromise = import(/* webpackIgnore: true */ `${'__wrangler'.replaceAll('_', '')}`).then(
    ({ getPlatformProxy }) =>
      getPlatformProxy({
        environment: process.env.CLOUDFLARE_ENV,
        remoteBindings: isProduction && process.env.OPEN_NEXT_LOCAL_BINDINGS !== 'true',
      } satisfies GetPlatformProxyOptions),
  )
  globalScope[cloudflareContextSymbol] = proxyPromise
  try {
    return await proxyPromise
  } catch (error) {
    delete globalScope[cloudflareContextSymbol]
    throw error
  }
}

/**
 * 为 Payload 选择合适的 Cloudflare 上下文来源
 * @returns 可供 Payload 使用的 Cloudflare 上下文
 */
async function getCloudflareContextForPayload(): Promise<CloudflareContext> {
  // Next.js 构建阶段只需要能成功创建 Payload 配置；此时不应启动 Wrangler 远程代理
  if (isNextBuild) {
    return {
      env: {
        D1: {} as CloudflareContext['env']['D1'],
        R2: {} as CloudflareContext['env']['R2'],
      },
    } as CloudflareContext
  }

  // Explicit local production verification must not open a remote D1 session.
  if (isCLI || !isProduction || process.env.OPEN_NEXT_LOCAL_BINDINGS === 'true') {
    return getCloudflareContextFromWrangler()
  }

  return getCloudflareContext({ async: true })
}

export default buildConfig({
  admin: {
    user: Users.slug,
    components: {
      afterNavLinks: [
        '/components/admin/replay/ReplayNav',
        '/components/admin/AnalyticsNavLink#AnalyticsNavLink',
      ],
      views: {
        analytics: {
          Component: '/components/admin/AnalyticsView#AnalyticsView',
          path: '/analytics',
          exact: true,
          meta: { title: '数据分析' },
        },
        visitReplays: {
          Component: '/components/admin/replay/ReplayView',
          path: '/visit-replays',
          exact: true,
        },
      },
    },
    importMap: {
      baseDir: path.resolve(dirname),
    },
    livePreview: ENABLE_PAYLOAD_LIVE_PREVIEW
      ? {
          collections: [...LIVE_PREVIEW_COLLECTIONS],
          globals: [...LIVE_PREVIEW_GLOBALS],
          url: ({ collectionConfig, data, globalConfig, locale }) =>
            buildLivePreviewURL({
              collectionSlug: collectionConfig?.slug,
              data,
              globalSlug: globalConfig?.slug,
              locale,
            }),
        }
      : undefined,
  },
  collections: [
    Users,
    McpApiKeys,
    withOfficialSnapshotCollectionHooks(Banners),
    withOfficialSnapshotCollectionHooks(SeoConfigs),
    withOfficialSnapshotCollectionHooks(Media),
    withOfficialSnapshotCollectionHooks(BlogPosts),
    withOfficialSnapshotCollectionHooks(WhatsNew),
    withOfficialSnapshotCollectionHooks(FeaturePages),
    withOfficialSnapshotCollectionHooks(ComparePages),
    withOfficialSnapshotCollectionHooks(UseCaseLibraryEntries),
    withOfficialSnapshotCollectionHooks(UseCasePages),
    withOfficialSnapshotCollectionHooks(FaqItems),
    withOfficialSnapshotCollectionHooks(FriendlyLinks),
    InviteRequests,
    LibrarySubscriptions,
  ],
  globals: [
    withOfficialSnapshotGlobalHooks(SiteSettings),
    LlmsTxt,
    withOfficialSnapshotGlobalHooks(MenuSettings),
    withOfficialSnapshotGlobalHooks(FeaturesPage),
    withOfficialSnapshotGlobalHooks(UseCasesPage),
    withOfficialSnapshotGlobalHooks(AboutPage),
    withOfficialSnapshotGlobalHooks(FaqPage),
    withOfficialSnapshotGlobalHooks(PricingPage),
    withOfficialSnapshotGlobalHooks(PrivacyPage),
    withOfficialSnapshotGlobalHooks(TermsPage),
  ],
  editor: lexicalEditor(),
  i18n: {
    fallbackLanguage: 'zh',
    supportedLanguages: {
      en: enTranslations,
      zh: zhTranslations,
    },
  },
  localization: {
    defaultLocale: 'en',
    fallback: true,
    locales: [
      {
        code: 'en',
        label: {
          en: 'English',
          zh: '英文',
        },
      },
      {
        code: 'zh',
        fallbackLocale: 'en',
        label: {
          en: 'Chinese',
          zh: '中文',
        },
      },
    ],
  },
  secret: payloadSecret,
  typescript: {
    outputFile: path.resolve(dirname, 'payload-types.ts'),
  },
  db: sqliteD1Adapter({
    binding: cloudflare.env.D1,
    // 本项目以 migration 为准，避免 dev 模式再次自动推送 schema 与正式迁移互相冲突。
    push: false,
  }),
  logger: isProduction ? cloudflareLogger : undefined,
  plugins: [
    r2Storage({
      bucket:
        process.env.OPEN_NEXT_LOCAL_BINDINGS === 'true'
          ? localR2Bucket(cloudflare.env.R2)
          : cloudflare.env.R2,
      collections: { media: true },
    }),
    seoPlugin({
      globals: [SiteSettings.slug],
      collections: [BlogPosts.slug, FeaturePages.slug, UseCasePages.slug],
      uploadsCollection: Media.slug,
      tabbedUI: true,
      generateTitle: ({ collectionConfig, doc }) => generateSeoTitle(doc, collectionConfig?.slug),
      generateDescription: ({ doc }) => generateSeoDescription(doc),
      generateURL: ({ collectionConfig, doc }) => generateSeoURL(doc, collectionConfig?.slug),
      fields: ({ defaultFields }) => getSeoFields(defaultFields),
    }),
    addBlogStructuredData,
    redirectsPlugin({
      // 当前仓库还没有页面内容集合，先降级为仅支持自定义 URL 的跳转管理
      collections: redirectTargetCollections,
      overrides: {
        labels: { singular: '重定向', plural: '重定向' },
        admin: {
          group: '网站管理',
          defaultColumns: ['from', 'resolvedTarget', 'type', '_status'],
          description: '仅已发布规则生效。填写站内路径，支持 301/302；禁止系统路径和循环跳转。',
        },
        access: {
          read: contentDocumentReadAccess,
          create: contentCreateAccess,
          update: contentUpdateAccess,
          delete: contentCreateAccess,
        },
        versions: PUBLIC_COLLECTION_VERSIONS,
        hooks: { beforeValidate: [validateRedirect] },
        fields: ({ defaultFields }) => [
          ...getRedirectFields(defaultFields),
          {
            name: 'resolvedTarget',
            type: 'text',
            label: '解析后的目标路径',
            admin: { readOnly: true },
          },
        ],
      },
      redirectTypes: ['301', '302'],
    }),
  ],
})
