import { parse, type DefaultTreeAdapterMap } from 'parse5'

type Node = DefaultTreeAdapterMap['node']
type Element = DefaultTreeAdapterMap['element']

function attr(el: Element, key: string) {
  return el.attrs.find((a) => a.name === key)?.value || ''
}

const normalize = (text: string) => text.replace(/\s+/g, ' ').trim()

async function digest(value: string) {
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value))
  return Array.from(new Uint8Array(bytes), (byte) => byte.toString(16).padStart(2, '0')).join('')
}

// Hash only public editorial fields. Never persist HTML, forms, scripts or request headers.
export async function fingerprint(html: string) {
  const doc = parse(html)
  const fields: Record<string, string[]> = {
    title: [],
    description: [],
    h1: [],
    body: [],
    media: [],
    links: [],
  }
  const skip = new Set(['script', 'style', 'template', 'noscript', 'svg', 'nav', 'footer'])
  function visit(node: Node, section = '') {
    if ('value' in node && node.nodeName === '#text') {
      const text = normalize(node.value)
      if (section && text) fields[section].push(text)
      return
    }
    if ('tagName' in node) {
      const tag = node.tagName
      if (
        skip.has(tag) ||
        attr(node, 'id') === 'final-cta' ||
        attr(node, 'class').split(/\s+/).includes('official-persistent-header')
      )
        return
      if (tag === 'meta' && attr(node, 'name').toLowerCase() === 'description') {
        fields.description.push(normalize(attr(node, 'content')))
      }
      if (tag === 'title' || tag === 'body' || tag === 'h1') section = tag
      if (section === 'body' || section === 'h1') {
        if (['img', 'video', 'source', 'audio', 'iframe'].includes(tag)) {
          fields.media.push(
            JSON.stringify([tag, ...['src', 'srcset', 'alt', 'poster'].map((k) => attr(node, k))]),
          )
        }
        if (tag === 'a' && attr(node, 'href')) fields.links.push(attr(node, 'href'))
      }
    }
    if ('childNodes' in node) for (const child of node.childNodes) visit(child, section)
  }
  visit(doc)
  if (
    !fields.title.length ||
    !(fields.body.length || fields.h1.length || fields.media.length) ||
    /\bclass\s*=\s*["'][^"']*\broute-loading\b/i.test(html) ||
    html.includes('NEXT_HTTP_ERROR_FALLBACK;404')
  ) {
    throw new Error('Incomplete page')
  }
  const hashes = await Promise.all(
    Object.entries(fields).map(
      async ([key, values]) =>
        [key, await digest(key === 'body' ? values.join(' ') : JSON.stringify(values))] as const,
    ),
  )
  const fieldHashes = JSON.stringify(Object.fromEntries(hashes))
  return { fieldHashes, hash: await digest(fieldHashes) }
}
