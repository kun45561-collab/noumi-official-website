import { MEME_CATEGORIES, MEMES_PATH, memeCategoryPath } from './meme-categories'
import { OFFICIAL_SITE_URL } from './official-site'
import { withoutRetiredUseCase } from './retired-use-case'
import { cache } from 'react'

import type { Llm } from '@/payload-types'
import { getSitePayloadClient } from '@/lib/site/payload-client'

/** 供 `/llms.txt` 与 `/llms-full.txt` 使用的全局配置 slug。 */
const LLMS_GLOBAL_SLUG = 'llms'

/** 读取范围：规范摘要或全文。 */
export type LlmsFileKind = 'content' | 'fullContent'

/**
 * 归一化 Code 字段内容：\r\n 统一为 \n 并去掉首尾空白。
 *
 * @param value Payload 字段原始值
 * @returns 非空文本；无内容时为空串
 */
function normalizeLlmsContent(value: unknown): string {
  if (typeof value !== 'string') {
    return ''
  }

  return value.replace(/\r\n/g, '\n').trim()
}

/**
 * 读取 llms 文件内容。
 *
 * 前台只读取已发布版本；未发布或从未保存时返回空串，由路由回 404。
 *
 * @param kind 字段名：`content` 或 `fullContent`
 * @returns 文件正文
 */
export const getLlmsFileContent = cache(async (kind: LlmsFileKind): Promise<string> => {
  const payload = await getSitePayloadClient()
  const doc: Llm = await payload.findGlobal({
    slug: LLMS_GLOBAL_SLUG,
    depth: 0,
    overrideAccess: false,
  })

  return withoutRetiredUseCase(normalizeLlmsContent(doc[kind]))
})

/**
 * 构造 llms 文件响应。
 *
 * 未发布时返回 404 而不是 200 空文件，避免 AI 爬虫把空文件当成有效清单缓存。
 * 已发布内容允许 CDN 缓存 60 秒，后台发布后一分钟内收敛。
 *
 * @param kind 字段名：`content` 或 `fullContent`
 * @returns 纯文本响应
 */
export async function buildLlmsResponse(kind: LlmsFileKind): Promise<Response> {
  const content = await getLlmsFileContent(kind)

  if (!content) {
    return new Response('Not Found\n', {
      status: 404,
      headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store' },
    })
  }

  const galleryUrl = new URL(MEMES_PATH, OFFICIAL_SITE_URL).href
  const galleryLink = `[Project Memes for Client-Facing Teams](${galleryUrl})`
  const gallerySection = [
    '## Project Memes',
    '',
    ...(kind === 'content'
      ? [`- ${galleryLink}: Workplace humor about live demos, RFPs, requirements, and project delivery. Browse by role and open the original image in the gallery.`]
      : [
          `${galleryLink} is Noumi’s collection of workplace humor for sales engineers, proposal teams, business analysts, and delivery teams. The collection covers technical demos, tender deadlines, conflicting requirements, handoffs, and scope changes.`,
          '',
          ...MEME_CATEGORIES.filter((category) => category.slug && category.index).map((category) => {
            const url = new URL(memeCategoryPath(category), OFFICIAL_SITE_URL).href
            return `- [${category.heading} Memes](${url}): ${category.description}`
          }),
        ]),
  ].join('\n')
  const body = content.includes(`(${galleryUrl})`) ? content : `${content}\n\n${gallerySection}`

  return new Response(`${body}\n`, {
    status: 200,
    headers: {
      'content-type': 'text/plain; charset=utf-8',
      'cache-control': 'public, max-age=0, s-maxage=60, stale-while-revalidate=300',
    },
  })
}
