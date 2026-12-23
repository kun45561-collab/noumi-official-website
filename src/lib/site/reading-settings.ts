import { z } from 'zod'
import { unified } from 'unified'
import remarkParse from 'remark-parse'

const text = z.string().default('')
const link = z
  .string()
  .trim()
  .refine((s) => {
    if (!s) return true
    if (!/^\/(?!\/)|^https:\/\/[a-z0-9]/i.test(s) || /[\s\\<>"]/u.test(s)) return false
    try {
      const url = new URL(s, 'https://noumi.ai')
      return url.protocol === 'https:' && !url.username && !url.password
    } catch {
      return false
    }
  }, '请输入站内路径或 HTTPS 地址')
  .default('')
const item = z.object({
  id: z.string().min(1),
  kind: z.enum(['summary', 'case', 'resource']),
  after: text,
  title: text,
  body: text,
  label: text,
  url: link,
  file: link,
  download: text,
  hidden: z.boolean().optional(),
})
export const settings = z.object({
  enabled: z.boolean().default(false),
  intro: text,
  cover: link,
  alt: text,
  primary: text,
  target: text,
  secondary: text,
  secondTarget: text,
  trial: z.enum(['default', 'custom', 'hide']).default('default'),
  trialTitle: text,
  trialBody: text,
  benefits: text,
  trialLabel: text,
  trialUrl: link,
  caseLabel: text,
  caseTitle: text,
  caseBody: text,
  caseUrl: link,
  caseImage: link,
  caseAlt: text,
  caseLink: text,
  blocks: z.array(item).default([]),
  short: z.record(z.string(), z.string()).default({}),
})
export type Reading = z.infer<typeof settings>
export type Block = Reading['blocks'][number]
export type Choice = {
  title: string
  url: string
  description: string
  image?: string
  alt?: string
  file?: string
}
export const defaults = settings.parse({})
export const lines = (s: string) =>
  s
    .split('\n')
    .map((x) => x.trim())
    .filter(Boolean)
type Node = { value?: string; children?: Node[] }
function words(node: Node): string {
  return node.value ?? node.children?.map(words).join('') ?? ''
}
export function headings(md: string) {
  const counts = new Map<string, number>()
  return unified()
    .use(remarkParse)
    .parse(md)
    .children.flatMap((n) => {
      if (n.type !== 'heading' || n.depth !== 2) return []
      const title = words(n as Node).trim()
      const count = (counts.get(title) ?? 0) + 1
      counts.set(title, count)
      return [count === 1 ? title : title + ' (' + count + ')']
    })
}
export function invalid(c: Reading, hs: string[]) {
  if (!c.enabled) return ''
  const targets = [...hs, '@faq']
  if (
    (c.primary && !targets.includes(c.target)) ||
    (c.secondary && !targets.includes(c.secondTarget))
  )
    return '首屏按钮需要重新选择对应的章节。'
  if (c.caseUrl && (!c.caseTitle || (c.caseImage && !c.caseAlt)))
    return '请填写案例标题和图片说明。'
  if (c.cover && !c.alt) return '请为备用封面填写图片说明。'
  for (const b of c.blocks) {
    if (b.hidden) continue
    if (b.after && !hs.includes(b.after)) return '正文标题已变化，请重新定位内容块：' + b.title
    if (!b.title.trim() || !b.body.trim()) return '请补齐内容块标题和正文。'
    if (b.kind !== 'summary' && (!b.label || !b.url)) return '请选择案例或资源并填写链接文字。'
  }
  return ''
}
