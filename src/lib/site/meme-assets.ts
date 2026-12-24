import type { MemeRoleKey } from './meme-categories'

export interface MemeRecord {
  id: string
  version: string
  batch: number
  slug: string
  role: Exclude<MemeRoleKey, 'all'>
  roleLabel: string
  title: string
  hook: string
  alt: string
  tags: string[]
  width: number
  height: number
}

// The original and every responsive variant share a slug. Derive their
// paths on each side of the server/client boundary instead of serializing six URLs per image.
export function withMemeAssets(record: MemeRecord) {
  const base = '/assets/memes/' + record.slug
  const src = base + '.webp'
  const variants = [360, 600, 900].map((width) => ({ width, url: base + '-' + width + '.webp' }))
  variants.push({ width: record.width, url: src })
  return { ...record, src, downloadSrc: base + '.png', variants }
}

export type MemeEntry = ReturnType<typeof withMemeAssets>
