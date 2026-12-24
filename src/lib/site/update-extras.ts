type Entity = Record<string, unknown>
const isObject = (x: unknown): x is Entity => !!x && typeof x === 'object' && !Array.isArray(x)
const nonempty = (x: unknown): x is string => typeof x === 'string' && !!x.trim()
const builtIn = new Set([
  'organization',
  'website',
  'article',
  'breadcrumblist',
  'collectionpage',
  'itemlist',
])
const contextOK = (v: unknown) =>
  v === undefined || v === 'https://schema.org' || v === 'https://schema.org/'
function publicURL(value: unknown) {
  if (!nonempty(value)) return false
  try {
    const u = new URL(value)
    return (
      ['http:', 'https:'].includes(u.protocol) &&
      !u.username &&
      !u.password &&
      !['localhost', '127.0.0.1', '[::1]'].includes(u.hostname)
    )
  } catch {
    return false
  }
}
function readNodes(raw: string): Entity[] {
  if (/<\/?script\b/i.test(raw)) throw Error('只粘贴 JSON 数据，请移除 script 标签。')
  if (raw.length > 64000) throw Error('补充数据过长，请控制在 64,000 个字符内。')
  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch {
    throw Error('JSON 格式有误，请检查双引号、逗号和括号。')
  }
  if (isObject(parsed) && '@graph' in parsed) {
    if (
      !contextOK(parsed['@context']) ||
      !Array.isArray(parsed['@graph']) ||
      Object.keys(parsed).some((k) => !['@context', '@graph'].includes(k))
    )
      throw Error('请使用标准的 schema.org @context 和 @graph 数组。')
    parsed = parsed['@graph']
  }
  const rows = Array.isArray(parsed) ? parsed : [parsed]
  if (!rows.length) throw Error('请添加至少一个对象，或清空补充内容。')
  const ids = new Set<string>(),
    seen = new Set<string>(),
    questions = new Set<string>()
  const normalize = (s: string) => s.trim().replace(/\s+/g, ' ').toLowerCase()
  function inspect(x: unknown, depth = 0) {
    if (depth > 20) throw Error('JSON 嵌套过深。')
    if (Array.isArray(x)) {
      for (const v of x) inspect(v, depth + 1)
      return
    }
    if (!isObject(x)) return
    if ('@graph' in x || '@context' in x) throw Error('请勿在补充内容中嵌套 @context 或 @graph。')
    if ('@type' in x) {
      const t = x['@type']
      if (!nonempty(t) || !/^[A-Za-z][A-Za-z0-9]*$/.test(t))
        throw Error('每个 @type 请填写单个类型名称，例如 FAQPage。')
      if (builtIn.has(t.toLowerCase())) throw Error(t + ' 由系统管理，请删除重复的配置。')
    }
    if ('@id' in x) {
      const id = x['@id']
      if (!nonempty(id) || (!/^#[a-zA-Z0-9_-]+$/.test(id) && !publicURL(id)))
        throw Error('@id 请使用完整网址或 # 开头的标识。')
      if (Object.keys(x).length > 1) {
        if (ids.has(id) || /#(?:organization|website)$/i.test(id))
          throw Error('存在重复或保留的 @id。')
        ids.add(id)
      }
    }
    for (const [k, v] of Object.entries(x)) {
      if (k.startsWith('@') && !['@id', '@type'].includes(k))
        throw Error('不支持的 JSON-LD 关键字：' + k)
      if (typeof v === 'string' && /^\s*(javascript|data|vbscript):/i.test(v))
        throw Error('链接请使用完整的 HTTP 或 HTTPS 网址。')
      inspect(v, depth + 1)
    }
  }
  return rows.map((r, i) => {
    if (!isObject(r) || !nonempty(r['@type']))
      throw Error('第 ' + (i + 1) + ' 项应为带 @type 的 JSON 对象。')
    if (!contextOK(r['@context'])) throw Error('@context 请使用 https://schema.org。')
    const node = { ...r }
    delete node['@context']
    inspect(node)
    const kind = r['@type']
    const key = kind.toLowerCase()
    let identity = String(node['@id'] || node.url || node.name || '')
    if (key === 'faqpage') {
      if (kind !== 'FAQPage') throw Error('请使用 FAQPage。')
      identity = ''
      const faq = Array.isArray(node.mainEntity) ? node.mainEntity : [node.mainEntity]
      if (!faq.length) throw Error('FAQPage 至少需要一条问答。')
      for (const q of faq) {
        if (
          !isObject(q) ||
          q['@type'] !== 'Question' ||
          !nonempty(q.name) ||
          !isObject(q.acceptedAnswer) ||
          q.acceptedAnswer['@type'] !== 'Answer' ||
          !nonempty(q.acceptedAnswer.text)
        )
          throw Error('请填写 Question 的 name 和 acceptedAnswer 中的 Answer 正文。')
        const question = normalize(q.name)
        if (questions.has(question)) throw Error('FAQ 中有重复的问题。')
        questions.add(question)
      }
    }
    if (key === 'videoobject') {
      if (kind !== 'VideoObject' || !nonempty(node.name) || !nonempty(node.description))
        throw Error('请填写 VideoObject 的 name 和 description。')
      const images = Array.isArray(node.thumbnailUrl) ? node.thumbnailUrl : [node.thumbnailUrl]
      if (!images.length || !images.every(publicURL))
        throw Error('thumbnailUrl 请填写可访问的缩略图网址。')
      if (
        !nonempty(node.uploadDate) ||
        !/^\d{4}-\d{2}-\d{2}(T.+)?$/.test(node.uploadDate) ||
        Number.isNaN(Date.parse(node.uploadDate))
      )
        throw Error('请填写有效的 uploadDate，例如 2026-12-10。')
      if (
        !(node.contentUrl || node.embedUrl) ||
        [node.contentUrl, node.embedUrl].some((u) => u !== undefined && !publicURL(u))
      )
        throw Error('请为视频设置有效的 contentUrl 或 embedUrl。')
      identity = String(node.contentUrl || node.embedUrl)
    }
    const signature = key + '|' + normalize(identity)
    if (seen.has(signature)) throw Error(kind + ' 重复。请合并同一条目的配置。')
    seen.add(signature)
    return node
  })
}
export function parseUpdateExtras(raw?: string | null): { nodes: Entity[]; error?: string } {
  if (raw == null || (typeof raw === 'string' && !raw.trim())) return { nodes: [] }
  try {
    return { nodes: readNodes(raw) }
  } catch (e) {
    return { nodes: [], error: e instanceof Error ? e.message : '请输入正确的 JSON。' }
  }
}
