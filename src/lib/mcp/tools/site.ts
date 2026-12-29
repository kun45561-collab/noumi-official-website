import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import { getCloudflareContext } from '@opennextjs/cloudflare'
import * as z from 'zod'

import { CMS_ADMIN_ROLES, CMS_CONTENT_UPDATE_ROLES, CMS_LEGAL_UPDATE_ROLES } from '@/access/cms'
import { readHomeModels, writeHomeModels } from '@/lib/site/home-models'
import { providerSlots } from '@/lib/site/home-model-options'
import { refreshOfficialSiteSnapshots } from '@/lib/site/official-cms'
import {
  acquireOfficialSnapshotRefreshLock,
  getOfficialSnapshotRefreshState,
  isOfficialSnapshotRuntimeAvailable,
  readOfficialSnapshotManifest,
  readOfficialSnapshotSettings,
  releaseOfficialSnapshotRefreshLock,
} from '@/lib/site/official-snapshot-store'

import { assertCmsRoles, assertMcpScopes, type McpAuthContext } from '../auth'
import { McpToolError, runMcpTool } from '../result'

/** 允许操作快照的后台角色。 */
const SNAPSHOT_ROLES = [...CMS_CONTENT_UPDATE_ROLES, ...CMS_LEGAL_UPDATE_ROLES] as const

/**
 * 读取 Worker 运行时健康状态。
 * @returns 健康信息
 */
async function readSiteHealth() {
  const { env } = await getCloudflareContext({ async: true })

  await Promise.all([
    env.D1.prepare('SELECT id FROM users LIMIT 1').all(),
    env.R2.head('__health__'),
  ])

  return {
    healthy: true,
    environment: process.env.APP_ENV || env.APP_ENV || 'production',
    instance: process.env.NEXT_PUBLIC_INSTANCE_ID || null,
    revision: process.env.NEXT_PUBLIC_BUILD_REVISION || null,
  }
}

/**
 * 注册站点运维工具。
 * @param server MCP Server
 * @param auth 认证上下文
 */
export function registerSiteTools(server: McpServer, auth: McpAuthContext): void {
  server.registerTool(
    'site_health',
    {
      title: '官网运行健康',
      description: '检查 D1、R2 绑定与当前部署 revision。不返回任何凭据。',
      annotations: { readOnlyHint: true, idempotentHint: true },
    },
    runMcpTool(async () => ({
      ...(await readSiteHealth()),
      keyLabel: auth.key.label,
    })),
  )

  server.registerTool(
    'site_home_models_get',
    {
      title: '读取首页演示模型',
      description: '读取对话框中的七个型号及当前版本。修改前请先读取。',
      annotations: { readOnlyHint: true, idempotentHint: true },
    },
    runMcpTool(async () => {
      assertMcpScopes(auth, ['read', 'ops'])
      return readHomeModels()
    }),
  )

  const names = (n: number) => z.array(z.string().min(1).max(48)).length(n)
  server.registerTool(
    'site_home_models_update',
    {
      title: '更新首页演示模型',
      description:
        '仅更新官网演示中显示的型号。请保留其他型号并提交完整名单。需要 ops 权限和管理员角色。',
      inputSchema: {
        version: z.string().min(1).max(100).describe('site_home_models_get 返回的版本'),
        models: z
          .object({
            claude: names(providerSlots.claude),
            gemini: names(providerSlots.gemini),
            gpt: names(providerSlots.gpt),
            deepseek: names(providerSlots.deepseek),
          })
          .strict(),
      },
      annotations: { readOnlyHint: false, destructiveHint: false },
    },
    runMcpTool(async ({ models, version }) => {
      assertMcpScopes(auth, ['ops'])
      assertCmsRoles(auth, CMS_ADMIN_ROLES)
      const result = await writeHomeModels(models, version)
      if (result.error === 'version_conflict')
        throw new McpToolError(result.error, '已有其他人更新，请重新读取后再修改。')
      if (result.error) throw new McpToolError(result.error, '请检查型号数量、长度及重复的名称。')
      return result
    }),
  )

  server.registerTool(
    'site_snapshot_status',
    {
      title: '官网快照状态',
      description: '读取 R2 快照 manifest、刷新锁状态、刷新间隔与是否需要刷新。',
      annotations: { readOnlyHint: true, idempotentHint: true },
    },
    runMcpTool(async () => {
      assertMcpScopes(auth, ['ops'])
      assertCmsRoles(auth, SNAPSHOT_ROLES)

      const [manifest, refreshState, runtimeAvailable, settings] = await Promise.all([
        readOfficialSnapshotManifest(),
        getOfficialSnapshotRefreshState(),
        isOfficialSnapshotRuntimeAvailable(),
        readOfficialSnapshotSettings(),
      ])

      return { manifest, refreshState, runtimeAvailable, settings }
    }),
  )

  server.registerTool(
    'site_snapshot_refresh',
    {
      title: '刷新官网快照',
      description:
        '手动刷新 R2 JSON 快照。mode=stale 只在内容过期时刷新；默认 full 强制刷新。需要 ops scope 与内容/法务角色。',
      inputSchema: {
        mode: z.enum(['full', 'stale']).optional().default('full'),
        reason: z.string().max(200).optional().describe('刷新原因，会写入锁记录。'),
      },
      annotations: { readOnlyHint: false, destructiveHint: false },
    },
    runMcpTool(async ({ mode, reason }) => {
      assertMcpScopes(auth, ['ops'])
      assertCmsRoles(auth, SNAPSHOT_ROLES)

      if (!(await isOfficialSnapshotRuntimeAvailable())) {
        throw new McpToolError('snapshot_unavailable', '快照 R2 运行时不可用。')
      }

      if (mode === 'stale') {
        const refreshState = await getOfficialSnapshotRefreshState()

        if (!refreshState.shouldRefresh) {
          return { ok: true, refreshState, skipped: true }
        }
      }

      const lockReason = reason?.trim() || 'mcp-manual'

      if (!(await acquireOfficialSnapshotRefreshLock(lockReason))) {
        throw new McpToolError('snapshot_locked', '快照刷新已在运行，请稍后再试。')
      }

      try {
        const result = await refreshOfficialSiteSnapshots({ reason: lockReason })

        return { ok: true, result }
      } finally {
        await releaseOfficialSnapshotRefreshLock()
      }
    }),
  )
}
