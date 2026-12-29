import { lastRun, tracksProduction, site } from './src/lib/site/page-changes/ledger'
import { scanPages } from './src/lib/site/page-changes/scan'
// @ts-ignore OpenNext 在构建后生成该入口，本地可能存在也可能不存在。
import openNextWorker from './.open-next/worker.js'
import buildManifest from './.next/build-manifest.json'
import { missingResourceHeader } from './src/lib/site/free-library-redirects'
import { resolveManagedRedirect } from './src/lib/site/managed-routing'
import { allowsHtmlSnapshot } from './src/lib/site/html-snapshot-policy'
import { htmlSuffixRedirectPath } from './src/lib/site/html-suffix'
import { legacyPageRedirectPath } from './src/lib/site/legacy-redirects'
import { lightSystemsRedirectTarget } from './src/lib/site/product-deep-links'
import { retiredUseCaseResponse } from './src/lib/site/retired-use-case'
import { getCanonicalRedirectUrl } from './src/lib/site/plugin-paths'
import { PREFERRED_SITE_URL } from './src/lib/site/url'
import { INTRO_VIDEO_PATHS, serveIntroVideo } from './src/lib/site/intro-video-range'
import { POSTHOG_INGEST_PATH, proxyPostHogIngest } from './src/lib/site/posthog-ingest-proxy'

/** 快照刷新 Worker 环境变量。 */
type SnapshotWorkerEnv = Cloudflare.Env & {
  NOUMI_DISABLE_SNAPSHOTS?: string
  /** 手动/定时刷新快照的独立 token。 */
  OFFICIAL_SNAPSHOT_REFRESH_TOKEN?: string
  /** 定时任务调用内部刷新 API 时使用的站点 origin。 */
  OFFICIAL_SNAPSHOT_REFRESH_ORIGIN?: string
  /** Payload 主密钥，未配置独立 token 时作为刷新 token 兜底。 */
  PAYLOAD_SECRET?: string
}

// Restore the middleware's 404 before existence probes or HTML snapshot writes see a 200.
async function fetchOpenNext(
  request: Request,
  env: SnapshotWorkerEnv,
  ctx: ExecutionContext,
): Promise<Response> {
  const response = await openNextWorker.fetch(request, env, ctx)
  if (response.headers.get(missingResourceHeader) !== '1') return response

  const headers = new Headers(response.headers)
  headers.delete(missingResourceHeader)
  const status = response.status === 200 ? 404 : response.status
  return new Response(response.body, { status, headers })
}

/** R2 中官网快照的默认目录前缀。 */
const DEFAULT_OFFICIAL_SNAPSHOT_R2_PREFIX = 'official-site-snapshots'
/** 跳过 HTML 快照读取的内部请求头。 */
const OFFICIAL_HTML_SNAPSHOT_BYPASS_HEADER = 'x-official-snapshot-bypass'
/** 快照预热及空 UA 兜底请求头：确保 Next.js htmlLimitedBots 命中并同步输出完整 <head> metadata。 */
const OFFICIAL_HTML_SNAPSHOT_USER_AGENT = 'NoumiSnapshotBot/1.0'
/** HTML 快照命中响应头。 */
const OFFICIAL_HTML_SNAPSHOT_HEADER = 'x-official-snapshot'
/** HTML 快照自定义元数据中的内容版本字段。 */
const OFFICIAL_HTML_SNAPSHOT_REVISION_METADATA = 'revision'
/** 不应按页面 HTML 快照处理的路径前缀。Compare 页使用当前构建的客户端脚本。 */
const HTML_SNAPSHOT_EXCLUDED_PREFIXES = [
  '/api',
  '/admin',
  '/_next',
  '/assets',
  '/cdn-cgi',
  '/compare',
]
/** 不应按页面 HTML 快照处理的独立文件路径。 */
const HTML_SNAPSHOT_EXCLUDED_PATHS = [
  '/apple-touch-icon.png',
  '/favicon.ico',
  '/favicon-48x48.png',
  '/favicon-96x96.png',
  '/favicon-192x192.png',
  '/noumi.svg',
  '/noumi-white.svg',
  '/robots.txt',
  '/sitemap.xml',
]
/** 带扩展名路径通常是静态资源，不写 HTML 快照。 */
const HTML_SNAPSHOT_FILE_PATTERN = /\/[^/?#]+\.[^/?#]+$/
/** HTML 快照中需要校验是否仍属于当前部署资产的 Next 静态资源。 */
const NEXT_STATIC_ASSET_PATTERN = /["'](\/_next\/static\/[^"']+\.(?:css|js)(?:\?[^"']*)?)["']/g
/** 单次命中最多校验的静态资源数量，避免异常 HTML 放大资源校验请求。 */
const MAX_HTML_SNAPSHOT_ASSET_CHECKS = 24
/**
 * 快照进入当前 colo 边缘缓存的有效期。
 * 与 `s-maxage` 一致；发布时 dirty marker 会立即清除本 colo 缓存，因此可以放心拉长。
 */
const OFFICIAL_HTML_EDGE_CACHE_SECONDS = 300
/**
 * 快照命中响应缓存头。
 * - 浏览器 `max-age=60`：回访/前进后退直接复用，不再等 TTFB。
 * - 发布通过 dirty marker 立即失效，最长陈旧不超过 `stale-while-revalidate`。
 */
const OFFICIAL_HTML_SNAPSHOT_CACHE_CONTROL = `public, max-age=60, s-maxage=${OFFICIAL_HTML_EDGE_CACHE_SECONDS}, stale-while-revalidate=86400`

// Next names these files static/<build id>/_buildManifest.js. CMS content can stay
// identical across deploys even when the scripts and styles of every page change.
const htmlBuildId = buildManifest.lowPriorityFiles
  ?.find((file) => file.endsWith('/_buildManifest.js'))
  ?.split('/')[1]

/**
 * 生成 HTML 边缘缓存 key。
 * 内容版本进入 key：刷新后自然落到新 key，不依赖 dirty marker 的清除时机。
 * @param request 当前请求
 * @param revision 当前内容版本
 * @returns 缓存 key 请求
 */
function createOfficialHtmlEdgeCacheKey(request: Request, revision: null | string): Request {
  const url = new URL(request.url)

  if (htmlBuildId) url.searchParams.set('__official_build', htmlBuildId)
  if (revision) {
    url.searchParams.set('__official_snapshot_revision', revision)
  }

  return new Request(url.toString(), { method: 'GET' })
}

/**
 * 判断值是否具备 Cache API 方法；Workers 提供 caches.default，DOM 类型声明里没有。
 * @param value 待检查值
 * @returns 是否为可用 Cache
 */
function isCacheLike(value: unknown): value is Cache {
  if (!value || typeof value !== 'object') {
    return false
  }

  return (
    'match' in value &&
    typeof value.match === 'function' &&
    'put' in value &&
    typeof value.put === 'function' &&
    'delete' in value &&
    typeof value.delete === 'function'
  )
}

/**
 * 读取当前 colo 的 Cache API；本地测试环境没有该实现时返回 null。
 * @returns Cache 实例或 null
 */
function getOfficialHtmlEdgeCache(): Cache | null {
  if (!htmlBuildId || typeof caches === 'undefined' || !('default' in caches)) {
    return null
  }

  return isCacheLike(caches.default) ? caches.default : null
}

/**
 * 读取边缘缓存的 HTML 快照；仍未失效时不再重复读 R2 快照与静态资源校验。
 * @param request 当前请求
 * @param versionPromise 请求开始时读取的快照版本
 * @returns 命中时返回响应，否则返回 null
 */
async function readOfficialHtmlEdgeCache(
  request: Request,
  versionPromise: null | Promise<OfficialSnapshotVersion>,
): Promise<Response | null> {
  if (request.method !== 'GET' || !canReadOfficialHtmlSnapshot(request) || !versionPromise) {
    return null
  }

  const cache = getOfficialHtmlEdgeCache()

  if (!cache) {
    return null
  }

  const version = await versionPromise
  const cacheKey = createOfficialHtmlEdgeCacheKey(request, version.revision)
  const cached = await cache.match(cacheKey)

  if (!cached) {
    return null
  }

  // 发布后 dirty marker 立即出现：清掉本 colo 的缓存，避免继续返回旧页面。
  if (version.dirty) {
    await cache.delete(cacheKey)

    return null
  }

  return cached
}

/**
 * 读取快照刷新 token。
 * @param env Worker 环境变量
 * @returns token；未配置时返回空串
 */
function getSnapshotRefreshToken(env: SnapshotWorkerEnv): string {
  return env.OFFICIAL_SNAPSHOT_REFRESH_TOKEN?.trim() || env.PAYLOAD_SECRET?.trim() || ''
}

/**
 * 读取定时刷新使用的站点 origin。
 * @param env Worker 环境变量
 * @returns 站点 origin
 */
function getSnapshotRefreshOrigin(env: SnapshotWorkerEnv): string {
  const rawOrigin = env.OFFICIAL_SNAPSHOT_REFRESH_ORIGIN?.trim() || 'https://noumi.ai'

  try {
    return new URL(rawOrigin).origin
  } catch {
    return 'https://noumi.ai'
  }
}

/**
 * 读取官网快照 R2 前缀。
 * @param env Worker 环境变量
 * @returns R2 key 前缀
 */
function getOfficialSnapshotPrefix(env: SnapshotWorkerEnv): string {
  const prefix = (env as { OFFICIAL_SNAPSHOT_R2_PREFIX?: string }).OFFICIAL_SNAPSHOT_R2_PREFIX

  return (prefix?.trim() || DEFAULT_OFFICIAL_SNAPSHOT_R2_PREFIX).replace(/^\/+|\/+$/g, '')
}

/** HTML 快照当前可用的内容版本。 */
type OfficialSnapshotVersion = {
  /** 是否存在未完成的内容变更；dirty 时所有 HTML 快照都不可用。 */
  dirty: boolean
  /** 当前 CMS 内容版本；null 表示 R2 里还没有可用版本信息。 */
  revision: string | null
}

/**
 * 读取当前快照内容版本。
 * 部署后的首轮可能还没有 revision.json，此时回退到 manifest 的生成时间，
 * 让旧 HTML 快照立即失效，而不是继续显示更换前的图片。
 * @param env Worker 环境变量
 * @returns 内容版本；快照系统不可用时返回 null
 */
async function readOfficialSnapshotRevision(env: SnapshotWorkerEnv): Promise<null | string> {
  const prefix = getOfficialSnapshotPrefix(env)
  const revisionObject = await env.R2.get(`${prefix}/revision.json`)

  if (revisionObject) {
    try {
      const data: unknown = await revisionObject.json()

      if (data && typeof data === 'object' && 'revision' in data) {
        const revision = data.revision

        if (typeof revision === 'string' && revision) {
          return revision
        }
      }
    } catch {
      // 回退到 manifest
    }
  }

  const manifestObject = await env.R2.get(`${prefix}/manifest.json`)

  if (!manifestObject) {
    return null
  }

  try {
    const data: unknown = await manifestObject.json()

    if (data && typeof data === 'object' && 'generatedAt' in data) {
      const generatedAt = data.generatedAt

      if (typeof generatedAt === 'string' && generatedAt) {
        return generatedAt
      }
    }

    return null
  } catch {
    return null
  }
}

/**
 * 编码路径片段，避免 R2 key 里出现不稳定字符。
 * @param segment URL 路径片段
 * @returns 安全片段
 */
function encodeSnapshotPathSegment(segment: string): string {
  try {
    return encodeURIComponent(decodeURIComponent(segment))
  } catch {
    return encodeURIComponent(segment)
  }
}

/**
 * 生成页面 HTML 快照 R2 key。
 * @param env Worker 环境变量
 * @param pathname 页面路径
 * @returns R2 key
 */
function createOfficialHtmlSnapshotKey(env: SnapshotWorkerEnv, pathname: string): string {
  const normalizedPathname = pathname === '/' ? '/' : pathname.replace(/\/+$/g, '')
  const pathKey =
    normalizedPathname === '/'
      ? 'index'
      : normalizedPathname.replace(/^\/+/, '').split('/').map(encodeSnapshotPathSegment).join('/')

  return `${getOfficialSnapshotPrefix(env)}/html/${pathKey}/index.html`
}

/**
 * 判断当前路径是否可做页面 HTML 快照。
 * @param pathname 请求路径
 * @returns 是否为可缓存页面路径
 */
function isOfficialHtmlSnapshotPath(pathname: string): boolean {
  if (HTML_SNAPSHOT_EXCLUDED_PATHS.includes(pathname)) {
    return false
  }

  if (
    HTML_SNAPSHOT_EXCLUDED_PREFIXES.some(
      (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
    )
  ) {
    return false
  }

  if (pathname !== '/' && pathname.endsWith('/')) {
    return false
  }

  return !HTML_SNAPSHOT_FILE_PATTERN.test(pathname)
}

/**
 * 判断请求是否处于草稿预览态。
 * @param request 当前请求
 * @returns 是否应绕过 HTML 快照
 */
function hasPreviewCookie(request: Request): boolean {
  const cookie = request.headers.get('cookie') || ''

  return cookie.includes('__prerender_bypass') || cookie.includes('__next_preview_data')
}

/**
 * 判断请求是否可以读取 HTML 快照。
 * @param request 当前请求
 * @returns 是否可以读取
 */
function canReadOfficialHtmlSnapshot(request: Request): boolean {
  const url = new URL(request.url)

  return (
    (request.method === 'GET' || request.method === 'HEAD') &&
    !request.headers.has(OFFICIAL_HTML_SNAPSHOT_BYPASS_HEADER) &&
    !hasPreviewCookie(request) &&
    !url.search &&
    isOfficialHtmlSnapshotPath(url.pathname)
  )
}

/**
 * 判断响应是否可以写入 HTML 快照。
 * @param response OpenNext 响应
 * @returns 是否可以缓存
 */
function canWriteOfficialHtmlSnapshot(response: Response): boolean {
  const contentType = response.headers.get('content-type') || ''

  return (
    response.status === 200 &&
    contentType.includes('text/html') &&
    !response.headers.has('set-cookie')
  )
}

/**
 * 从 HTML 中提取 Next 静态资源路径。
 * @param html 页面 HTML 快照
 * @returns 去重后的静态资源路径
 */
function extractNextStaticAssetPaths(html: string): string[] {
  const paths = new Set<string>()

  for (const match of html.matchAll(NEXT_STATIC_ASSET_PATTERN)) {
    const path = match[1]

    if (path) {
      paths.add(path)
    }

    if (paths.size >= MAX_HTML_SNAPSHOT_ASSET_CHECKS) {
      break
    }
  }

  return Array.from(paths)
}

/**
 * 校验单个 Next 静态资源是否存在于当前部署。
 * @param request 当前请求
 * @param env Worker 环境变量
 * @param assetPath 资源路径
 * @returns 是否可以安全引用
 */
async function isOfficialStaticAssetAvailable(
  request: Request,
  env: SnapshotWorkerEnv,
  assetPath: string,
): Promise<boolean> {
  try {
    const response = await env.ASSETS.fetch(
      new Request(new URL(assetPath, request.url), {
        method: 'HEAD',
      }),
    )

    if (!response.ok) {
      console.warn('[official-snapshot] skipped stale HTML snapshot because asset is missing', {
        assetPath,
        status: response.status,
      })

      return false
    }

    // 缺失的构建产物会落到 HTML fallback，状态仍是 200；必须校验 MIME 才不会把旧构建的脚本当成存在。
    const contentType = response.headers.get('content-type') || ''
    const expectedType = assetPath.endsWith('.css') ? 'text/css' : 'javascript'

    if (!contentType.includes(expectedType)) {
      console.warn('[official-snapshot] skipped stale HTML snapshot because asset type changed', {
        assetPath,
        contentType,
      })

      return false
    }
  } catch (error) {
    console.warn('[official-snapshot] skipped asset compatibility check', {
      assetPath,
      error,
    })

    return true
  }

  return true
}

/**
 * 判断 HTML 快照引用的静态资源是否仍存在于当前部署。
 * @param request 当前请求
 * @param env Worker 环境变量
 * @param html HTML 快照内容
 * @returns 是否可以安全返回该 HTML 快照
 */
async function isOfficialHtmlSnapshotAssetCompatible(
  request: Request,
  env: SnapshotWorkerEnv,
  html: string,
): Promise<boolean> {
  const assetPaths = extractNextStaticAssetPaths(html)

  if (assetPaths.length === 0) {
    return true
  }

  const verdicts = await Promise.all(
    assetPaths.map((assetPath) => isOfficialStaticAssetAvailable(request, env, assetPath)),
  )

  return verdicts.every(Boolean)
}

/**
 * 读取快照脏标记是否存在。
 * @param env Worker 环境变量
 * @returns 是否存在 dirty marker
 */
async function hasOfficialSnapshotDirtyMarker(env: SnapshotWorkerEnv): Promise<boolean> {
  const object = await env.R2.get(`${getOfficialSnapshotPrefix(env)}/dirty.json`)

  return Boolean(object)
}

/**
 * 读取 R2 HTML 页面快照。
 * @param request 当前请求
 * @param env Worker 环境变量
 * @param versionPromise 请求开始时读取的快照版本
 * @returns 命中时返回响应，否则返回 null
 */
async function readOfficialHtmlSnapshot(
  request: Request,
  env: SnapshotWorkerEnv,
  versionPromise: null | Promise<OfficialSnapshotVersion>,
): Promise<Response | null> {
  if (!canReadOfficialHtmlSnapshot(request) || !versionPromise) {
    return null
  }

  const { pathname } = new URL(request.url)
  const snapshotKey = createOfficialHtmlSnapshotKey(env, pathname)
  // dirty/revision 与快照正文并行读取，避免串行 RTT。
  const [version, object] = await Promise.all([versionPromise, env.R2.get(snapshotKey)])

  if (version.dirty || !object) {
    return null
  }

  // 内容已变化但 HTML 仍是上一版：删掉让本次请求走实时渲染并回填新快照。
  const storedRevision = object.customMetadata?.[OFFICIAL_HTML_SNAPSHOT_REVISION_METADATA]

  if (version.revision && storedRevision !== version.revision) {
    await env.R2.delete(snapshotKey)

    return null
  }

  const html = await object.text()
  if (!allowsHtmlSnapshot(html, pathname)) {
    await env.R2.delete(snapshotKey)

    return null
  }

  if (!(await isOfficialHtmlSnapshotAssetCompatible(request, env, html))) {
    // 删除旧构建的快照：实时渲染会回填当前构建的 HTML；没有 revision 时也能避免反复校验。
    await env.R2.delete(snapshotKey)

    return null
  }

  const headers = new Headers({
    'cache-control': OFFICIAL_HTML_SNAPSHOT_CACHE_CONTROL,
    'content-type': object.httpMetadata?.contentType || 'text/html; charset=utf-8',
    [OFFICIAL_HTML_SNAPSHOT_HEADER]: 'hit',
  })

  return new Response(request.method === 'HEAD' ? null : html, {
    headers,
    status: 200,
  })
}

/**
 * 写入 R2 HTML 页面快照。
 * @param env Worker 环境变量
 * @param pathname 页面路径
 * @param response OpenNext 响应
 * @param revision 渲染该页面时使用的内容版本
 */
async function writeOfficialHtmlSnapshot(
  env: SnapshotWorkerEnv,
  pathname: string,
  response: Response,
  revision: null | string,
): Promise<void> {
  // 没有内容版本时不写：否则无法判断这份 HTML 是否仍与 CMS 一致。
  if (!revision || !canWriteOfficialHtmlSnapshot(response)) {
    return
  }

  if (await hasOfficialSnapshotDirtyMarker(env)) {
    return
  }

  const html = await response.text()
  if (!allowsHtmlSnapshot(html, pathname)) return

  await env.R2.put(createOfficialHtmlSnapshotKey(env, pathname), html, {
    customMetadata: {
      generatedAt: new Date().toISOString(),
      pathname,
      [OFFICIAL_HTML_SNAPSHOT_REVISION_METADATA]: revision,
    },
    httpMetadata: {
      contentType: 'text/html; charset=utf-8',
    },
  })
}

/**
 * 在后台机会性回填当前页面 HTML 快照。
 * @param request 当前请求
 * @param response OpenNext 响应
 * @param env Worker 环境变量
 * @param ctx Worker 执行上下文
 * @param revision 渲染该响应前读取的内容版本
 */
function scheduleOfficialHtmlSnapshotBackfill(
  request: Request,
  response: Response,
  env: SnapshotWorkerEnv,
  ctx: ExecutionContext,
  revision: null | string,
): void {
  const url = new URL(request.url)

  if (
    request.method !== 'GET' ||
    request.headers.has(OFFICIAL_HTML_SNAPSHOT_BYPASS_HEADER) ||
    url.search ||
    !isOfficialHtmlSnapshotPath(url.pathname)
  ) {
    return
  }

  // 记录渲染开始前的版本：若渲染期间内容又变了，这份 HTML 会自动判旧。
  ctx.waitUntil(writeOfficialHtmlSnapshot(env, url.pathname, response.clone(), revision))
}

/**
 * 重新渲染并写入单个页面 HTML 快照。
 * @param route 页面路径
 * @param env Worker 环境变量
 * @param ctx Worker 执行上下文
 * @param revision 本次刷新产生的内容版本
 */
async function renderOfficialHtmlSnapshotRoute(
  route: string,
  env: SnapshotWorkerEnv,
  ctx: ExecutionContext,
  revision: null | string,
): Promise<void> {
  const url = new URL(route, getSnapshotRefreshOrigin(env))

  if (!isOfficialHtmlSnapshotPath(url.pathname) || !revision) {
    return
  }

  const response = await fetchOpenNext(
    new Request(url, {
      headers: {
        [OFFICIAL_HTML_SNAPSHOT_BYPASS_HEADER]: '1',
        'user-agent': OFFICIAL_HTML_SNAPSHOT_USER_AGENT,
        'x-noumi-routing-checked': '1',
      },
      method: 'GET',
    }),
    env,
    ctx,
  )

  await writeOfficialHtmlSnapshot(env, url.pathname, response, revision)
}

/**
 * 从刷新 API 响应中读取本次覆盖的公开路由。
 * @param response 刷新 API 响应
 * @returns 公开路由列表
 */
async function readSnapshotRoutesFromRefreshResponse(response: Response): Promise<string[]> {
  try {
    const body = (await response.json()) as {
      result?: {
        routes?: unknown
      }
    }
    const routes = body.result?.routes

    return Array.isArray(routes)
      ? routes.filter((route): route is string => typeof route === 'string')
      : []
  } catch {
    return []
  }
}

/**
 * 按刷新结果重建全站页面 HTML 快照。
 * @param response 刷新 API 响应
 * @param env Worker 环境变量
 * @param ctx Worker 执行上下文
 */
async function populateOfficialHtmlSnapshotsFromRefreshResponse(
  response: Response,
  env: SnapshotWorkerEnv,
  ctx: ExecutionContext,
): Promise<void> {
  const routes = await readSnapshotRoutesFromRefreshResponse(response)
  const revision = await readOfficialSnapshotRevision(env)

  // 后台重建只负责预热；未覆盖到的路由在下次访问时按 revision 自动失效重渲染。
  for (const route of Array.from(new Set(routes))) {
    await renderOfficialHtmlSnapshotRoute(route, env, ctx, revision)
  }
}

/**
 * 判断请求是否为手动刷新 API。
 * @param request 当前请求
 * @returns 是否为刷新 API 请求
 */
function isOfficialSnapshotRefreshApiRequest(request: Request): boolean {
  const url = new URL(request.url)

  return request.method === 'POST' && url.pathname === '/api/site/snapshots/refresh'
}

/**
 * 通过同一个手动刷新 API 触发全站快照刷新。
 * @param controller Cloudflare Cron 控制器
 * @param env Worker 环境变量
 * @param ctx Worker 执行上下文
 */
async function refreshOfficialSnapshotsFromCron(
  controller: ScheduledController,
  env: SnapshotWorkerEnv,
  ctx: ExecutionContext,
): Promise<void> {
  const token = getSnapshotRefreshToken(env)

  if (!token) {
    console.warn('[official-snapshot] skipped cron refresh because refresh token is missing')
    return
  }

  const url = new URL('/api/site/snapshots/refresh', getSnapshotRefreshOrigin(env))
  const last = tracksProduction(env) ? await lastRun(env.D1) : null
  const overdue =
    tracksProduction(env) &&
    (last?.deployment !== env.CF_VERSION_METADATA?.id ||
      Date.now() - Date.parse(last.started_at) > 86400000)
  url.searchParams.set('mode', overdue ? 'force' : 'stale')
  url.searchParams.set('reason', `cron:${controller.cron}`)

  const response = await fetchOpenNext(
    new Request(url, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
      method: 'POST',
    }),
    env,
    ctx,
  )

  if (!response.ok) {
    console.error('[official-snapshot] cron refresh failed', {
      status: response.status,
      text: await response.text(),
    })

    return
  }

  // Even when the JSON refresh is skipped, resume unfinished page checks.
  if (tracksProduction(env)) await verifyPages(env, ctx, 24)
  await populateOfficialHtmlSnapshotsFromRefreshResponse(response.clone(), env, ctx)
}

/**
 * 构造托管重定向的 D1 查询函数。
 * @param env Worker 环境变量
 * @returns 单跳查询函数
 */
function lookupManagedRedirectRule(
  env: SnapshotWorkerEnv,
): (path: string) => Promise<{ target: string; type: string } | null> {
  return async (path) =>
    env.D1.prepare(
      'SELECT resolved_target AS target, type FROM redirects WHERE "from" = ? AND _status = ? LIMIT 1',
    )
      .bind(path, 'published')
      .first<{ target: string; type: string }>()
}

// Exercise exactly the anonymous GET path, including redirects and live HTML caches.
async function verifyPages(
  env: SnapshotWorkerEnv,
  ctx: ExecutionContext,
  limit = 8,
  priorityOnly = false,
) {
  if (await hasOfficialSnapshotDirtyMarker(env)) return null
  return scanPages(
    env.D1,
    (url) =>
      handler.fetch(
        new Request(url, {
          headers: { 'user-agent': OFFICIAL_HTML_SNAPSHOT_USER_AGENT, accept: 'text/html' },
        }),
        env,
        ctx,
      ),
    limit,
    priorityOnly,
  )
}

const handler = {
  /**
   * 重定向先于快照，避免旧 HTML 绕过路由迁移；其余请求交给快照或 OpenNext。
   */
  async fetch(request: Request, env: SnapshotWorkerEnv, ctx: ExecutionContext): Promise<Response> {
    const url = new URL(request.url)
    if (url.pathname === '/api/site/page-changes/scan') {
      if (!tracksProduction(env) || url.origin !== site || request.method !== 'POST') {
        return new Response(null, { status: 404 })
      }
      const token = env.OFFICIAL_SNAPSHOT_REFRESH_TOKEN?.trim()
      if (!token || request.headers.get('authorization') !== 'Bearer ' + token) {
        return new Response(null, { status: 401 })
      }
      const progress = await verifyPages(env, ctx, 8, url.searchParams.get('priority') === '1')
      return Response.json(progress, {
        status: progress ? 200 : 409,
        headers: { 'cache-control': 'no-store' },
      })
    }
    const lightSystemsTarget = lightSystemsRedirectTarget(url.hostname, url.pathname, url.search)
    if (lightSystemsTarget) return Response.redirect(lightSystemsTarget.toString(), 307)
    const gone = retiredUseCaseResponse(request.method, url.pathname)
    if (gone) return gone
    const siteOrigin = new URL(PREFERRED_SITE_URL)
    const wwwHostname = `www.${siteOrigin.hostname}`

    // 产品登录入口只回官网首页；www 的页面级 301 由边缘规则处理后仍会落到这里。
    if (
      (url.hostname === siteOrigin.hostname || url.hostname === wwwHostname) &&
      (url.pathname === '/auth' || url.pathname === '/auth/')
    ) {
      return Response.redirect(`${siteOrigin.origin}/`, 302)
    }

    // www 归官网：页面回首选域名；旧产品 webhook 原样代理到产品站。
    if (url.hostname === wwwHostname) {
      if (
        url.pathname.startsWith('/api/im/') ||
        url.pathname.startsWith('/_api/commercial/webhooks/') ||
        url.pathname.startsWith('/api/commercial/webhooks/')
      ) {
        const target = new URL(request.url)
        target.protocol = siteOrigin.protocol
        target.hostname = `app.${siteOrigin.hostname}`
        return fetch(new Request(target, request))
      }
      if (request.method === 'GET' || request.method === 'HEAD') {
        const isAuthPath = url.pathname === '/auth' || url.pathname === '/auth/'
        const target = new URL(request.url)
        target.protocol = siteOrigin.protocol
        target.host = siteOrigin.host
        if (isAuthPath) target.pathname = '/'
        return Response.redirect(target.toString(), isAuthPath ? 302 : 301)
      }
    }

    const legacyTarget = legacyPageRedirectPath(url.pathname)
    if (legacyTarget && (request.method === 'GET' || request.method === 'HEAD')) {
      url.pathname = legacyTarget
      return Response.redirect(url.toString(), 301)
    }

    const htmlTarget = htmlSuffixRedirectPath(request.method, url.pathname)
    if (htmlTarget) {
      const target = new URL(url)
      target.pathname = htmlTarget
      try {
        // 只有去掉后缀后的页面真实存在才跳转；直接探测 OpenNext，避免自请求递归。
        // 带上 routing 标记：探测只是一次存在性检查，不需要再查托管重定向。
        const probeHeaders = new Headers(request.headers)
        probeHeaders.set('x-noumi-routing-checked', '1')
        const probe = await fetchOpenNext(
          new Request(target, { method: 'HEAD', headers: probeHeaders }),
          env,
          ctx,
        )
        await probe.body?.cancel()
        if (probe.status < 400) {
          return Response.redirect(target.toString(), 301)
        }
      } catch (error) {
        console.error('[official-html-suffix] target probe failed', error)
      }
    }

    // PostHog 同域 ingest 必须先于 canonical redirect：PostHog 的接口路径以 `/` 结尾，
    // 若先归一化尾斜杠会把 `/ingest/e/` 重定向成 `/ingest/e`，capture 直接失效。
    if (
      url.pathname === POSTHOG_INGEST_PATH ||
      url.pathname.startsWith(`${POSTHOG_INGEST_PATH}/`)
    ) {
      return proxyPostHogIngest(request, ctx)
    }

    if (
      INTRO_VIDEO_PATHS.has(url.pathname) &&
      (request.method === 'GET' || request.method === 'HEAD')
    ) {
      return serveIntroVideo(request, await env.ASSETS.fetch(request))
    }

    const redirect = getCanonicalRedirectUrl(url, request.method)
    if (redirect) return Response.redirect(redirect.toString(), 301)
    const headers = new Headers(request.headers)
    headers.set('x-noumi-routing-checked', '1')
    if (!headers.get('user-agent')?.trim()) {
      headers.set('user-agent', OFFICIAL_HTML_SNAPSHOT_USER_AGENT)
    }
    request = new Request(request, { headers })
    if (env.NOUMI_DISABLE_SNAPSHOTS === 'true') return fetchOpenNext(request, env, ctx)

    // 快照版本与托管重定向并行读取；重定向仍然优先于缓存命中。
    const snapshotVersionPromise: null | Promise<OfficialSnapshotVersion> =
      canReadOfficialHtmlSnapshot(request)
        ? Promise.all([hasOfficialSnapshotDirtyMarker(env), readOfficialSnapshotRevision(env)])
            .then(([dirty, revision]): OfficialSnapshotVersion => ({ dirty, revision }))
            .catch((error): OfficialSnapshotVersion => {
              // R2 读取失败时按 dirty 处理：宁可实时渲染，也不要返回无法校验的旧 HTML。
              console.error('[official-snapshot] failed to read snapshot version', error)

              return { dirty: true, revision: null }
            })
        : null

    // 边缘缓存与托管重定向并行查询：重定向仍然优先于缓存命中，
    // 这样新增规则能立即生效，而不必等本 colo 的 60s/300s 缓存过期。
    const shouldResolveManagedRedirect =
      ['GET', 'HEAD'].includes(request.method) &&
      !/^\/(api|admin|_next|assets|cdn-cgi)(\/|$)/.test(url.pathname)

    const [edgeCachedResponse, redirectRule] = await Promise.all([
      readOfficialHtmlEdgeCache(request, snapshotVersionPromise),
      shouldResolveManagedRedirect
        ? resolveManagedRedirect(url.pathname, lookupManagedRedirectRule(env)).catch(
            (error): null => {
              console.error('Managed redirect lookup failed', error)

              return null
            },
          )
        : Promise.resolve(null),
    ])

    if (redirectRule) {
      url.pathname = redirectRule.target

      return Response.redirect(url.toString(), Number(redirectRule.type))
    }

    if (edgeCachedResponse) {
      return edgeCachedResponse
    }

    const snapshotResponse = await readOfficialHtmlSnapshot(request, env, snapshotVersionPromise)
    // 版本在实时渲染前已经读取；用它标记回填的 HTML，渲染期间内容变化会让该快照自动失效。
    const snapshotVersion = snapshotVersionPromise ? await snapshotVersionPromise : null

    if (snapshotResponse) {
      const cache = getOfficialHtmlEdgeCache()

      if (cache && request.method === 'GET') {
        ctx.waitUntil(
          cache.put(
            createOfficialHtmlEdgeCacheKey(request, snapshotVersion?.revision ?? null),
            snapshotResponse.clone(),
          ),
        )
      }

      return snapshotResponse
    }

    const response = await fetchOpenNext(request, env, ctx)

    scheduleOfficialHtmlSnapshotBackfill(
      request,
      response,
      env,
      ctx,
      snapshotVersion?.revision ?? null,
    )

    if (isOfficialSnapshotRefreshApiRequest(request) && response.ok) {
      if (tracksProduction(env)) ctx.waitUntil(verifyPages(env, ctx))
      ctx.waitUntil(populateOfficialHtmlSnapshotsFromRefreshResponse(response.clone(), env, ctx))
    }

    return response
  },

  /**
   * Cloudflare Cron 定时刷新 R2 JSON 快照。
   */
  scheduled(controller: ScheduledController, env: SnapshotWorkerEnv, ctx: ExecutionContext): void {
    ctx.waitUntil(refreshOfficialSnapshotsFromCron(controller, env, ctx))
  },
}

// Apply environment headers after all response paths, including cached HTML.
export default {
  ...handler,
  async fetch(request: Request, env: SnapshotWorkerEnv, ctx: ExecutionContext): Promise<Response> {
    const response = await handler.fetch(request, env, ctx)
    if (env.APP_ENV !== 'staging' && env.APP_ENV !== 'local') return response
    const result = new Response(response.body, response)
    result.headers.set('X-Robots-Tag', 'noindex, nofollow')
    result.headers.set('X-Noumi-Environment', env.APP_ENV)
    return result
  },
}
