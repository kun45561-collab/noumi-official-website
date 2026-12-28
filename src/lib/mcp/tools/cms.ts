import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import type { CollectionSlug, GlobalSlug, SelectType, TypedLocale, Where } from 'payload'
import * as z from 'zod'

import { assertMcpScopes, type McpAuthContext } from '../auth'
import { McpToolError, runMcpTool } from '../result'
import { sanitizeMcpValue } from '../sanitize'
import { describeCms, getMcpCollection, getMcpGlobal, isMcpCollectionWritable } from '../schema'
import {
  buildPreviewURL,
  getCollectionPreviewPath,
  getGlobalPreviewPath,
  LIVE_PREVIEW_COLLECTIONS,
  LIVE_PREVIEW_GLOBALS,
} from '@/lib/site/publishing'

/** 一次查询最多返回的文档数。 */
const MAX_FIND_LIMIT = 50

/** 关系展开最大深度。 */
const MAX_DEPTH = 3

/** 预览地址兜底站点。 */
const DEFAULT_SITE_URL = 'https://noumi.ai'

/** 允许上传的图片 MIME。 */
const ALLOWED_MEDIA_TYPES: Record<string, true> = {
  'image/avif': true,
  'image/gif': true,
  'image/jpeg': true,
  'image/png': true,
  'image/svg+xml': true,
  'image/webp': true,
}

/** 媒体上传的最大解码体积（4 MiB）。 */
const MAX_MEDIA_BYTES = 4 * 1024 * 1024

/** 工具共用的集合/全局参数。 */
const collectionArgument = z.string().min(1).describe('集合 slug，例如 blog-posts。')
const globalArgument = z.string().min(1).describe('全局 slug，例如 site-settings。')
const idArgument = z.union([z.string().min(1), z.number()]).describe('文档 ID。')
const dataArgument = z
  .record(z.string(), z.unknown())
  .describe('Payload 字段对象；嵌套关系/数组直接使用 JSON。')
const whereArgument = z
  .record(z.string(), z.unknown())
  .optional()
  .describe('Payload where 查询对象，例如 {"_status":{"equals":"draft"}}。')
const selectArgument = z
  .record(z.string(), z.unknown())
  .optional()
  .describe('Payload select 对象；只返回指定字段，能显著减少结果体积。')
const localeArgument = z.string().optional().describe('语言代码，例如 en、zh；读取时可用 all。')
const depthArgument = z
  .number()
  .int()
  .min(0)
  .max(MAX_DEPTH)
  .optional()
  .default(0)
  .describe(`关系展开深度，0-${MAX_DEPTH}。`)
const draftArgument = z.boolean().optional().describe('是否读写草稿版本。')
const limitArgument = z
  .number()
  .int()
  .min(1)
  .max(MAX_FIND_LIMIT)
  .optional()
  .default(10)
  .describe(`每页数量，1-${MAX_FIND_LIMIT}。`)
const pageArgument = z.number().int().min(1).optional().default(1).describe('页码。')
const sortArgument = z.string().optional().describe('排序，例如 -updatedAt 或 title。')

/** 工具注解；让客户端知道工具是否会写数据。 */
const READ_ANNOTATIONS = { readOnlyHint: true, idempotentHint: true } as const
const WRITE_ANNOTATIONS = { readOnlyHint: false, destructiveHint: false } as const
const DELETE_ANNOTATIONS = { readOnlyHint: false, destructiveHint: true } as const

/**
 * 读取集合是否启用草稿。
 * @param collection 集合配置
 * @returns 是否启用 drafts
 */
function hasDrafts(collection: { versions?: unknown }): boolean {
  if (
    !collection.versions ||
    typeof collection.versions !== 'object' ||
    !('drafts' in collection.versions)
  ) {
    return false
  }

  return Boolean(collection.versions.drafts)
}

/**
 * 清理客户端不应直接写入的控制字段。
 * `_status` 只允许通过 cms_publish 修改，防止 update 隐式发布。
 * @param data 原始字段对象
 * @returns 新对象
 */
function cleanWriteData(data: Record<string, unknown>): Record<string, unknown> {
  const output = { ...data }

  delete output.id
  delete output.createdAt
  delete output.updatedAt
  delete output._status

  return output
}

/**
 * 解析并校验集合写入权限。
 * @param auth 认证上下文
 * @param slug 集合 slug
 * @returns 集合配置
 */
function resolveWritableCollection(auth: McpAuthContext, slug: string) {
  const collection = getMcpCollection(auth.payload, slug)

  if (!isMcpCollectionWritable(collection.slug)) {
    throw new McpToolError(
      'collection_read_only',
      `集合 ${collection.slug} 不允许通过 MCP 写入；请在 Payload 后台操作。`,
    )
  }

  return collection
}

/**
 * 生成预览地址。
 * @param auth 认证上下文
 * @param kind 类型
 * @param slug slug
 * @param id 集合文档 ID
 * @param locale 语言
 * @returns 完整预览 URL
 */
async function buildMcpPreviewURL(
  auth: McpAuthContext,
  kind: 'collection' | 'global',
  slug: string,
  id: number | string | undefined,
  locale: string | undefined,
): Promise<string> {
  let path: null | string = null

  if (kind === 'global') {
    const global = getMcpGlobal(auth.payload, slug)

    if (!(LIVE_PREVIEW_GLOBALS as readonly string[]).includes(global.slug)) {
      throw new McpToolError('preview_unsupported', `全局 ${global.slug} 不支持预览。`)
    }

    path = getGlobalPreviewPath(global.slug as Parameters<typeof getGlobalPreviewPath>[0])
  } else {
    const collection = getMcpCollection(auth.payload, slug)

    if (!(LIVE_PREVIEW_COLLECTIONS as readonly string[]).includes(collection.slug)) {
      throw new McpToolError('preview_unsupported', `集合 ${collection.slug} 不支持预览。`)
    }

    if (id == null) {
      throw new McpToolError('missing_id', '集合预览需要文档 ID。')
    }

    const doc = await auth.payload.findByID({
      collection: collection.slug as CollectionSlug,
      id,
      depth: 0,
      draft: true,
      user: auth.user,
      overrideAccess: false,
    } as Parameters<typeof auth.payload.findByID>[0])

    path = getCollectionPreviewPath(
      collection.slug as Parameters<typeof getCollectionPreviewPath>[0],
      doc as Parameters<typeof getCollectionPreviewPath>[1],
    )
  }

  const previewPath = buildPreviewURL({ locale, path })

  if (!previewPath) {
    throw new McpToolError('preview_unavailable', '预览密钥未配置，无法生成预览地址。')
  }

  return new URL(previewPath, process.env.NEXT_PUBLIC_SITE_URL || DEFAULT_SITE_URL).toString()
}

/**
 * 注册通用 CMS 工具。
 * @param server MCP Server
 * @param auth 认证上下文
 */
export function registerCmsTools(server: McpServer, auth: McpAuthContext): void {
  server.registerTool(
    'cms_whoami',
    {
      title: 'MCP 身份与权限',
      description: '查看当前 API Key 绑定的用户、角色和 Key scope。用于排障。',
      annotations: READ_ANNOTATIONS,
    },
    runMcpTool(async () => ({
      user: sanitizeMcpValue(auth.user),
      key: auth.key,
    })),
  )

  server.registerTool(
    'cms_describe',
    {
      title: '查看 CMS 结构',
      description:
        '列出 MCP 可访问的集合/全局、字段和操作。先不带 slug 查看列表，再带 slug 查看字段细节。',
      inputSchema: {
        target: z.enum(['all', 'collection', 'global']).optional().default('all'),
        slug: z.string().optional().describe('可选：集合或全局 slug。'),
      },
      annotations: READ_ANNOTATIONS,
    },
    runMcpTool(async ({ slug, target }) => {
      assertMcpScopes(auth, ['read'])

      return {
        ...describeCms(auth.payload, target, slug),
        keyScopes: auth.key.scopes,
        userRoles: auth.user.roles ?? [],
      }
    }),
  )

  server.registerTool(
    'cms_find',
    {
      title: '查询文档',
      description:
        '分页查询集合。读取已发布内容时不要传 draft；编辑草稿时传 draft=true。结果过大时使用 select 或降低 limit。',
      inputSchema: {
        collection: collectionArgument,
        depth: depthArgument,
        draft: draftArgument,
        limit: limitArgument,
        locale: localeArgument,
        page: pageArgument,
        select: selectArgument,
        sort: sortArgument,
        where: whereArgument,
      },
      annotations: READ_ANNOTATIONS,
    },
    runMcpTool(async ({ collection, depth, draft, limit, locale, page, select, sort, where }) => {
      assertMcpScopes(auth, ['read'])
      const target = getMcpCollection(auth.payload, collection)
      const result = await auth.payload.find({
        collection: target.slug as CollectionSlug,
        depth,
        draft,
        limit,
        locale: locale as TypedLocale | undefined,
        overrideAccess: false,
        page,
        select: select as SelectType | undefined,
        sort,
        user: auth.user,
        where: where as Where | undefined,
      } as Parameters<typeof auth.payload.find>[0])

      return sanitizeMcpValue({
        docs: result.docs,
        hasNextPage: result.hasNextPage,
        hasPrevPage: result.hasPrevPage,
        page: result.page,
        totalDocs: result.totalDocs,
        totalPages: result.totalPages,
      })
    }),
  )

  server.registerTool(
    'cms_get',
    {
      title: '读取单个文档',
      description: '按 ID 读取文档；草稿内容传 draft=true。',
      inputSchema: {
        collection: collectionArgument,
        depth: depthArgument,
        draft: draftArgument,
        id: idArgument,
        locale: localeArgument,
        select: selectArgument,
      },
      annotations: READ_ANNOTATIONS,
    },
    runMcpTool(async ({ collection, depth, draft, id, locale, select }) => {
      assertMcpScopes(auth, ['read'])
      const target = getMcpCollection(auth.payload, collection)
      const doc = await auth.payload.findByID({
        collection: target.slug as CollectionSlug,
        depth,
        draft,
        id,
        locale: locale as TypedLocale | undefined,
        overrideAccess: false,
        select: select as SelectType | undefined,
        user: auth.user,
      } as Parameters<typeof auth.payload.findByID>[0])

      return sanitizeMcpValue(doc)
    }),
  )

  server.registerTool(
    'cms_create',
    {
      title: '创建文档',
      description:
        '创建文档。启用版本的内容默认保存为草稿，不会直接上线；发布请再调用 cms_publish。媒体文件请用 cms_media_upload。',
      inputSchema: {
        collection: collectionArgument,
        data: dataArgument,
        draft: draftArgument,
        locale: localeArgument,
      },
      annotations: WRITE_ANNOTATIONS,
    },
    runMcpTool(async ({ collection, data, draft, locale }) => {
      assertMcpScopes(auth, ['write'])
      const target = resolveWritableCollection(auth, collection)

      if (target.slug === 'media') {
        throw new McpToolError('use_media_upload', '创建媒体请使用 cms_media_upload。')
      }

      const doc = await auth.payload.create({
        context: { pageChangeSource: 'mcp' },
        collection: target.slug as CollectionSlug,
        data: cleanWriteData(data),
        depth: 0,
        draft: hasDrafts(target) ? (draft ?? true) : undefined,
        locale: locale as TypedLocale | undefined,
        overrideAccess: false,
        user: auth.user,
      } as Parameters<typeof auth.payload.create>[0])

      return sanitizeMcpValue(doc)
    }),
  )

  server.registerTool(
    'cms_update',
    {
      title: '更新文档',
      description: '更新文档。启用版本的内容默认只改草稿；_status 会被忽略，发布请用 cms_publish。',
      inputSchema: {
        collection: collectionArgument,
        data: dataArgument,
        draft: draftArgument,
        id: idArgument,
        locale: localeArgument,
      },
      annotations: WRITE_ANNOTATIONS,
    },
    runMcpTool(async ({ collection, data, draft, id, locale }) => {
      assertMcpScopes(auth, ['write'])
      const target = resolveWritableCollection(auth, collection)
      const doc = await auth.payload.update({
        context: { pageChangeSource: 'mcp' },
        collection: target.slug as CollectionSlug,
        data: cleanWriteData(data),
        depth: 0,
        draft: hasDrafts(target) ? (draft ?? true) : undefined,
        id,
        locale: locale as TypedLocale | undefined,
        overrideAccess: false,
        user: auth.user,
      } as Parameters<typeof auth.payload.update>[0])

      return sanitizeMcpValue(doc)
    }),
  )

  server.registerTool(
    'cms_publish',
    {
      title: '发布/下线文档',
      description:
        '显式切换集合文档或全局的发布状态。publish=true 上线，false 下线；这是唯一允许修改 _status 的工具。',
      inputSchema: {
        collection: collectionArgument.optional(),
        global: globalArgument.optional(),
        id: idArgument.optional(),
        locale: localeArgument,
        publish: z.boolean().describe('true 发布，false 下线。'),
      },
      annotations: WRITE_ANNOTATIONS,
    },
    runMcpTool(async ({ collection, global, id, locale, publish }) => {
      assertMcpScopes(auth, ['publish'])

      if (Boolean(collection) === Boolean(global)) {
        throw new McpToolError('invalid_target', 'collection 与 global 必须二选一。')
      }

      const status = publish ? 'published' : 'draft'

      if (collection) {
        const target = resolveWritableCollection(auth, collection)

        if (!hasDrafts(target) || id == null) {
          throw new McpToolError('not_versioned', '该集合未启用草稿或缺少文档 ID。')
        }

        const doc = await auth.payload.update({
          context: { pageChangeSource: 'mcp' },
          collection: target.slug as CollectionSlug,
          data: { _status: status },
          draft: !publish,
          id,
          locale: locale as TypedLocale | undefined,
          overrideAccess: false,
          user: auth.user,
        } as Parameters<typeof auth.payload.update>[0])

        return sanitizeMcpValue(doc)
      }

      const target = getMcpGlobal(auth.payload, global!)
      const doc = await auth.payload.updateGlobal({
        context: { pageChangeSource: 'mcp' },
        slug: target.slug as GlobalSlug,
        data: { _status: status },
        draft: !publish,
        locale: locale as TypedLocale | undefined,
        overrideAccess: false,
        user: auth.user,
      } as Parameters<typeof auth.payload.updateGlobal>[0])

      return sanitizeMcpValue(doc)
    }),
  )

  server.registerTool(
    'cms_delete',
    {
      title: '删除文档',
      description:
        '按 ID 永久删除文档。必须传 confirm=true；不支持按条件批量删除。用户和 MCP Key 不允许通过此工具删除。',
      inputSchema: {
        collection: collectionArgument,
        confirm: z.literal(true).describe('必须显式传 true。'),
        id: idArgument,
      },
      annotations: DELETE_ANNOTATIONS,
    },
    runMcpTool(async ({ collection, id }) => {
      assertMcpScopes(auth, ['delete'])
      const target = resolveWritableCollection(auth, collection)
      const doc = await auth.payload.delete({
        context: { pageChangeSource: 'mcp' },
        collection: target.slug as CollectionSlug,
        id,
        overrideAccess: false,
        user: auth.user,
      })

      return sanitizeMcpValue(doc)
    }),
  )

  server.registerTool(
    'cms_global_get',
    {
      title: '读取全局配置',
      description: '读取站点设置、菜单、页面等全局配置；草稿传 draft=true。',
      inputSchema: {
        depth: depthArgument,
        draft: draftArgument,
        global: globalArgument,
        locale: localeArgument,
        select: selectArgument,
      },
      annotations: READ_ANNOTATIONS,
    },
    runMcpTool(async ({ depth, draft, global, locale, select }) => {
      assertMcpScopes(auth, ['read'])
      const target = getMcpGlobal(auth.payload, global)
      const doc = await auth.payload.findGlobal({
        slug: target.slug as GlobalSlug,
        depth,
        draft,
        locale: locale as TypedLocale | undefined,
        overrideAccess: false,
        select: select as SelectType | undefined,
        user: auth.user,
      } as Parameters<typeof auth.payload.findGlobal>[0])

      return sanitizeMcpValue(doc)
    }),
  )

  server.registerTool(
    'cms_global_update',
    {
      title: '更新全局配置',
      description: '更新全局配置。启用版本时默认只改草稿；_status 会被忽略，发布请用 cms_publish。',
      inputSchema: {
        data: dataArgument,
        draft: draftArgument,
        global: globalArgument,
        locale: localeArgument,
      },
      annotations: WRITE_ANNOTATIONS,
    },
    runMcpTool(async ({ data, draft, global, locale }) => {
      assertMcpScopes(auth, ['write'])
      const target = getMcpGlobal(auth.payload, global)
      const doc = await auth.payload.updateGlobal({
        context: { pageChangeSource: 'mcp' },
        slug: target.slug as GlobalSlug,
        data: cleanWriteData(data),
        draft: hasDrafts(target) ? (draft ?? true) : undefined,
        locale: locale as TypedLocale | undefined,
        overrideAccess: false,
        user: auth.user,
      } as Parameters<typeof auth.payload.updateGlobal>[0])

      return sanitizeMcpValue(doc)
    }),
  )

  server.registerTool(
    'cms_versions_list',
    {
      title: '查看版本历史',
      description: '列出集合文档或全局的版本历史。集合需要文档 ID；全局不需要。',
      inputSchema: {
        collection: collectionArgument.optional(),
        depth: depthArgument,
        global: globalArgument.optional(),
        id: idArgument.optional(),
        limit: limitArgument,
        page: pageArgument,
        select: selectArgument,
      },
      annotations: READ_ANNOTATIONS,
    },
    runMcpTool(async ({ collection, depth, global, id, limit, page, select }) => {
      assertMcpScopes(auth, ['read'])

      if (Boolean(collection) === Boolean(global)) {
        throw new McpToolError('invalid_target', 'collection 与 global 必须二选一。')
      }

      if (collection) {
        const target = getMcpCollection(auth.payload, collection)

        if (id == null) {
          throw new McpToolError('missing_id', '集合版本历史需要文档 ID。')
        }

        const result = await auth.payload.findVersions({
          collection: target.slug as CollectionSlug,
          depth,
          limit,
          overrideAccess: false,
          page,
          select: select as SelectType | undefined,
          sort: '-updatedAt',
          user: auth.user,
          where: { parent: { equals: id } },
        } as Parameters<typeof auth.payload.findVersions>[0])

        return sanitizeMcpValue(result)
      }

      const target = getMcpGlobal(auth.payload, global!)
      const result = await auth.payload.findGlobalVersions({
        slug: target.slug as GlobalSlug,
        depth,
        limit,
        overrideAccess: false,
        page,
        select: select as SelectType | undefined,
        sort: '-updatedAt',
        user: auth.user,
      } as Parameters<typeof auth.payload.findGlobalVersions>[0])

      return sanitizeMcpValue(result)
    }),
  )

  server.registerTool(
    'cms_versions_restore',
    {
      title: '恢复版本',
      description: '按版本 ID 恢复集合文档或全局。恢复后仍按草稿/发布规则处理。',
      inputSchema: {
        collection: collectionArgument.optional(),
        global: globalArgument.optional(),
        id: z.union([z.string().min(1), z.number()]).describe('版本 ID。'),
      },
      annotations: WRITE_ANNOTATIONS,
    },
    runMcpTool(async ({ collection, global, id }) => {
      assertMcpScopes(auth, ['write'])

      if (Boolean(collection) === Boolean(global)) {
        throw new McpToolError('invalid_target', 'collection 与 global 必须二选一。')
      }

      if (collection) {
        const target = resolveWritableCollection(auth, collection)
        const doc = await auth.payload.restoreVersion({
          context: { pageChangeSource: 'mcp' },
          collection: target.slug as CollectionSlug,
          id,
          overrideAccess: false,
          user: auth.user,
        } as Parameters<typeof auth.payload.restoreVersion>[0])

        return sanitizeMcpValue(doc)
      }

      const target = getMcpGlobal(auth.payload, global!)
      const doc = await auth.payload.restoreGlobalVersion({
        context: { pageChangeSource: 'mcp' },
        slug: target.slug as GlobalSlug,
        id,
        overrideAccess: false,
        user: auth.user,
      } as Parameters<typeof auth.payload.restoreGlobalVersion>[0])

      return sanitizeMcpValue(doc)
    }),
  )

  server.registerTool(
    'cms_media_upload',
    {
      title: '上传媒体',
      description:
        '上传图片到 media 集合，返回媒体 ID 和 URL。只接受 base64 数据，最大 4 MiB；更大的文件请在后台处理。',
      inputSchema: {
        alt: z.string().min(1).describe('替代文本，必填。'),
        base64: z.string().min(1).describe('base64 编码的文件内容，不要包含 data: 前缀。'),
        filename: z.string().min(1).max(200).describe('安全文件名，例如 hero.webp。'),
        mimeType: z.string().min(1).describe('MIME，例如 image/webp。'),
      },
      annotations: WRITE_ANNOTATIONS,
    },
    runMcpTool(async ({ alt, base64, filename, mimeType }) => {
      assertMcpScopes(auth, ['media'])

      if (ALLOWED_MEDIA_TYPES[mimeType] !== true) {
        throw new McpToolError('invalid_media_type', `不支持的 MIME：${mimeType}`)
      }

      if (/[/\\]/.test(filename) || filename.includes('..')) {
        throw new McpToolError('invalid_filename', 'filename 只能是文件名，不能包含路径。')
      }

      const buffer = Buffer.from(base64, 'base64')

      if (buffer.length === 0 || buffer.length > MAX_MEDIA_BYTES) {
        throw new McpToolError(
          'invalid_media_size',
          `媒体大小必须在 1 字节到 ${MAX_MEDIA_BYTES} 字节之间。`,
        )
      }

      const media = getMcpCollection(auth.payload, 'media')

      const doc = await auth.payload.create({
        context: { pageChangeSource: 'mcp' },
        collection: media.slug as CollectionSlug,
        data: { alt },
        depth: 0,
        file: {
          data: buffer,
          mimetype: mimeType,
          name: filename,
          size: buffer.length,
        },
        overrideAccess: false,
        user: auth.user,
      } as Parameters<typeof auth.payload.create>[0])

      return sanitizeMcpValue(doc)
    }),
  )

  server.registerTool(
    'cms_preview_url',
    {
      title: '生成草稿预览地址',
      description: '为支持预览的集合文档或全局生成带短期预览密钥的 URL。',
      inputSchema: {
        collection: collectionArgument.optional(),
        global: globalArgument.optional(),
        id: idArgument.optional(),
        locale: localeArgument,
      },
      annotations: READ_ANNOTATIONS,
    },
    runMcpTool(async ({ collection, global, id, locale }) => {
      assertMcpScopes(auth, ['read'])

      if (Boolean(collection) === Boolean(global)) {
        throw new McpToolError('invalid_target', 'collection 与 global 必须二选一。')
      }

      return {
        url: await buildMcpPreviewURL(
          auth,
          collection ? 'collection' : 'global',
          collection ?? global!,
          id,
          locale,
        ),
      }
    }),
  )
}
