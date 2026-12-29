import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import { getCloudflareContext } from '@opennextjs/cloudflare'
import * as z from 'zod'

import { CMS_USER_ROLES } from '@/access/cms'
import { pageURL, site } from '@/lib/site/page-changes/ledger'
import { assertCmsRoles, assertMcpScopes, type McpAuthContext } from '../auth'
import { McpToolError, runMcpTool } from '../result'

const filters = {
  period: z
    .enum(['today', 'yesterday', 'last7', 'last30'])
    .optional()
    .describe('北京时间，近 7/30 天含今天。与 from、to 互斥。'),
  from: z.iso.date().optional().describe('开始日期 YYYY-MM-DD（含当天，北京时间）'),
  to: z.iso.date().optional().describe('结束日期 YYYY-MM-DD（含当天，北京时间）'),
  source: z.enum(['deploy', 'cms', 'mcp', 'reconcile']).optional(),
  changeType: z.enum(['new', 'updated']).optional(),
}
const moduleFilter = {
  module: z
    .string()
    .trim()
    .min(1)
    .max(128)
    .optional()
    .describe('精确匹配模块，如 home、blog、plugins、resources、use-cases。'),
}
const pagination = {
  limit: z.int().min(1).max(50).default(20),
  beforeId: z
    .int()
    .positive()
    .optional()
    .describe('续页时沿用筛选条件，传上次返回的 nextBeforeId。'),
}
const grouping = z.enum(['module', 'day', 'source'])
type Filters = z.infer<z.ZodObject<typeof filters & typeof moduleFilter>>
type ListQuery = Filters & { limit: number; beforeId?: number }
const annotations = {
  readOnlyHint: true,
  idempotentHint: true,
  destructiveHint: false,
  openWorldHint: false,
}
const dayMs = 86_400_000
const offset = 8 * 3600000
const day = (ms: number) => new Date(ms + offset).toISOString().slice(0, 10)

function queryRange(input: Filters) {
  let { from, to } = input
  if (input.period) {
    if (from || to) throw new McpToolError('invalid_range', 'period 与 from、to 不能同时使用。')
    const now = Date.now()
    to = day(now - (input.period === 'yesterday' ? dayMs : 0))
    from =
      input.period === 'last7'
        ? day(now - 6 * dayMs)
        : input.period === 'last30'
          ? day(now - 29 * dayMs)
          : to
  }
  if (from && to && from > to) throw new McpToolError('invalid_range', '开始日期不能晚于结束日期。')
  return { from: from ?? null, to: to ?? null, timeZone: 'Asia/Shanghai' }
}

function where(input: Filters, url?: string) {
  const range = queryRange(input)
  const clauses: string[] = []
  const params: (string | number)[] = []
  const add = (condition: string, value: string) => {
    clauses.push(condition)
    params.push(value)
  }
  // Convert the inclusive local date range to indexed UTC bounds.
  if (range.from) add('effective_at >= ?', new Date(range.from + 'T00:00:00+08:00').toISOString())
  if (range.to)
    add(
      'effective_at < ?',
      new Date(Date.parse(range.to + 'T00:00:00+08:00') + dayMs).toISOString(),
    )
  if (input.module) add('module = ?', input.module)
  if (input.source) add('source = ?', input.source)
  if (input.changeType) add('change_type = ?', input.changeType)
  if (url) add('url = ?', url)
  return { range, sql: clauses.length ? clauses.join(' AND ') : '1', params }
}

function canonicalUrl(value: string) {
  const invalid = new McpToolError(
    'invalid_url',
    '请填写 https://noumi.ai 下的公开页面 URL 或以 / 开头的路径。',
  )
  if (!/^(?:https:\/\/noumi\.ai(?:\/|$)|\/(?!\/))/i.test(value) || value.includes('\\'))
    throw invalid
  const url = new URL(value, site)
  const path = url.pathname.replace(/\/+$/, '') || '/'
  const page = url.searchParams.get('page')
  const pagination =
    page && /^\/resources(?:\/(?:templates|ai-skills))?$/.test(path) ? '?page=' + page : ''
  const normalized = pageURL(path + pagination)
  if (!normalized || url.origin !== site || url.searchParams.has('preview')) throw invalid
  return normalized
}

async function query(
  auth: McpAuthContext,
  read: (db: D1Database) => Promise<Record<string, unknown>>,
) {
  assertMcpScopes(auth, ['read'])
  assertCmsRoles(auth, CMS_USER_ROLES)
  try {
    const {
      env: { D1 },
    } = await getCloudflareContext({ async: true })
    const coverage = await D1.prepare(
      `SELECT
      (SELECT started_at FROM page_change_runs ORDER BY id LIMIT 1) AS trackingStartedAt,
      count(*) AS pendingPages, count(*) FILTER (WHERE attempts>=3) AS failedPages
      FROM page_change_state WHERE pending=1`,
    ).first()
    return { ...(await read(D1)), coverage }
  } catch (error) {
    if (error instanceof McpToolError) throw error
    throw new McpToolError('page_changes_unavailable', '页面变更日志暂时不可用，请稍后重试。')
  }
}

async function list(db: D1Database, input: ListQuery, url?: string) {
  const { sql, params, range } = where(input, url)
  if (input.beforeId) params.push(input.beforeId)
  const { results } = await db
    .prepare(
      `SELECT id,url,module,change_type AS changeType,
    effective_at AS effectiveAt,source,changed_fields AS changedFields
    FROM page_change_logs WHERE ${sql}${input.beforeId ? ' AND id < ?' : ''}
    ORDER BY id DESC LIMIT ?`,
    )
    .bind(...params, input.limit + 1)
    .all<{ id: number; changedFields: string }>()
  const items = results
    .slice(0, input.limit)
    .map((row) => ({ ...row, changedFields: JSON.parse(row.changedFields) as string[] }))
  return { range, items, nextBeforeId: results.length > input.limit ? items.at(-1)?.id : null }
}

async function stats(db: D1Database, input: Filters & { groupBy: z.infer<typeof grouping> }) {
  const { sql, params, range } = where(input)
  const group = { day: "date(effective_at, '+8 hours')", module: 'module', source: 'source' }[
    input.groupBy
  ]
  const counts = `count(*) AS events,
    count(DISTINCT CASE WHEN change_type='new' THEN url END) AS newPages,
    count(*) FILTER (WHERE change_type='updated') AS updates,
    count(DISTINCT CASE WHEN change_type='updated' THEN url END) AS updatedPages,
    count(DISTINCT url) AS changedPages`
  // Calculate distinct totals across the entire range, never by adding daily counts.
  const { results } = await db
    .prepare(
      `WITH matches AS (
    SELECT effective_at, module, source, url, change_type FROM page_change_logs WHERE ${sql}
  ) SELECT NULL AS groupKey,${counts} FROM matches
    UNION ALL SELECT ${group} AS groupKey,${counts} FROM matches GROUP BY 1
    ORDER BY groupKey`,
    )
    .bind(...params)
    .all<{
      groupKey: string | null
      events: number
      newPages: number
      updates: number
      updatedPages: number
      changedPages: number
    }>()
  const [{ groupKey: _totalKey, ...totals }, ...groups] = results
  return {
    range,
    groupBy: input.groupBy,
    totals,
    groups,
  }
}

export function registerPageChangeTools(server: McpServer, auth: McpAuthContext) {
  server.registerTool(
    'page_changes_list',
    {
      title: '官网页面变更明细',
      description:
        '按入账顺序从新到旧列出每次公开生效的新增和更新，含变更字段及来源。默认所有日期，时间戳为 UTC。需要 read 权限。',
      inputSchema: { ...filters, ...moduleFilter, ...pagination },
      annotations,
    },
    runMcpTool(async (input) => query(auth, (db) => list(db, input))),
  )
  server.registerTool(
    'page_changes_stats',
    {
      title: '官网上新和更新统计',
      description:
        '默认按模块汇总全部记录，可按北京时间日期或来源分组。newPages 为新增页数，updates 为更新次数，updatedPages 为去重更新页数，changedPages 为所有变更涉及的去重页数。需要 read 权限。',
      inputSchema: { ...filters, ...moduleFilter, groupBy: grouping.default('module') },
      annotations,
    },
    runMcpTool(async (input) => query(auth, (db) => stats(db, input))),
  )
  server.registerTool(
    'page_changes_history',
    {
      title: '单页变更历史',
      description:
        '查询指定官网 URL 的全部已记录变更，可分页。tracked 表示曾确认公开，初始建档不会产生新增事件。lastCheckedAt 是核对时间，不能用作修改时间。需要 read 权限。',
      inputSchema: { ...filters, ...pagination, url: z.string().trim().min(1).max(2048) },
      annotations,
    },
    runMcpTool(async (input) =>
      query(auth, async (db) => {
        const url = canonicalUrl(input.url)
        const state = await db
          .prepare('SELECT checked_at AS lastCheckedAt, pending FROM page_change_state WHERE url=?')
          .bind(url)
          .first<{ lastCheckedAt: string | null; pending: number }>()
        return {
          url,
          tracked: Boolean(state?.lastCheckedAt),
          lastCheckedAt: state?.lastCheckedAt ?? null,
          pending: Boolean(state?.pending),
          ...(await list(db, input, url)),
        }
      }),
    ),
  )
}
