import { unified } from 'unified'
import remarkParse from 'remark-parse'
import remarkGfm from 'remark-gfm'
import remarkRehype from 'remark-rehype'
import rehypeRaw from 'rehype-raw'
import rehypeSanitize, { defaultSchema } from 'rehype-sanitize'
import rehypeSlug from 'rehype-slug'
import rehypeAutolinkHeadings from 'rehype-autolink-headings'
import rehypeHighlight from 'rehype-highlight'
import rehypeStringify from 'rehype-stringify'

/**
 * Markdown 渲染安全白名单
 * 在 rehype-sanitize 默认 schema(GitHub 风格)之上补充 GFM 任务列表复选框。
 * 默认已禁止 script/iframe/style/表单、事件属性与非 http(s) 协议链接。
 */
const sanitizeSchema: typeof defaultSchema = {
  ...defaultSchema,
  tagNames: [...(defaultSchema.tagNames ?? []), 'input', 'caption', 'figure', 'figcaption'],
  attributes: {
    ...defaultSchema.attributes,
    input: ['type', 'checked', 'disabled'],
    div: [
      ...(defaultSchema.attributes?.div ?? []),
      ['className', 'case-table'],
      ['role', 'region'],
      ['tabIndex', 0],
      'ariaLabel',
    ],
    th: [...(defaultSchema.attributes?.th ?? []), ['scope', 'col', 'row']],
  },
}

/**
 * Markdown → 净化后 HTML 的渲染管线(模块级构建一次):
 * GFM 解析 → 放行原生 HTML → 白名单净化 → 标题锚点 → 代码高亮 → 序列化。
 */
const processor = unified()
  .use(remarkParse)
  .use(remarkGfm)
  .use(remarkRehype, { allowDangerousHtml: true })
  .use(rehypeRaw)
  .use(rehypeSanitize, sanitizeSchema)
  .use(rehypeSlug)
  .use(rehypeAutolinkHeadings, {
    behavior: 'wrap',
    properties: { className: ['heading-anchor'], ariaLabel: 'Link to section' },
  })
  .use(rehypeHighlight)
  .use(rehypeStringify)

/**
 * 将 Markdown 文本渲染为净化后的 HTML 字符串。
 * 服务端渲染使用;内容已过白名单,可直接经 dangerouslySetInnerHTML 输出。
 * @param markdown Markdown 原稿
 * @returns 净化后的 HTML
 */
export function renderMarkdownToHtml(markdown: string): string {
  let tree = processor.parse(markdown)
  const codeBlockStarts = tree.children.flatMap((node) => {
    if (node.type !== 'html') return []
    const start = node.position?.start.offset
    const end = node.position?.end.offset
    if (start === undefined || end === undefined) return []

    // Give imported HTML code its own Markdown block so GFM leaves literal pipe rows alone.
    return Array.from(
      markdown.slice(start, end).matchAll(/<\/p>\r?\n(?=<pre><code\b)/gi),
      (match) => start + match.index + match[0].length,
    )
  })

  if (codeBlockStarts.length) {
    for (const offset of codeBlockStarts.reverse()) {
      markdown = markdown.slice(0, offset) + '\n' + markdown.slice(offset)
    }
    tree = processor.parse(markdown)
  }

  return processor.stringify(processor.runSync(tree))
}
