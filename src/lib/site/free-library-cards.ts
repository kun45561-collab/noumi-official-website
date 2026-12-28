import { createHash } from 'node:crypto'
import {
  credit,
  fileExt,
  orderResources,
  resources,
  scenarioFor,
  searchRow,
  type Resource,
} from './free-library'
import type { BrowseRow } from './free-library-browse'
import type { CardData } from '@/components/site/free-library/FreeLibraryControls'

// Only these fields cross the client boundary. Keep the long-form copy, FAQ,
// source records and original skill instructions on the server.
export function coverFor(item: Resource) {
  const { format, cover, coverAlt, coverOrient, body } = item
  return {
    format,
    cover,
    coverAlt,
    coverOrient,
    body: item.kind === 'prompt' ? body : '',
    tint: scenarioFor(item).tint,
  }
}

export function cardFor(item: Resource): CardData {
  return {
    slug: item.slug,
    stage: item.stage,
    ...coverFor(item),
    title: item.title,
    kind: item.kind,
    author: credit(item),
    download: item.kind === 'prompt' ? null : item.skill?.zip || item.file,
    downloadLabel:
      item.edition?.action ?? (item.skill ? 'Download skill (.zip)' : 'Download ' + fileExt(item)),
    companionAction: item.edition?.companionAction,
    shareSource: item.shareParam ?? item.companion?.shareParam,
  }
}

// Only include public card data and search tokens. One immutable library
// snapshot can serve the grid, its search route and every type or stage.
function createCatalogue() {
  const rows: BrowseRow[] = orderResources(resources).map((item) => {
    const card = cardFor(item)
    const alternatives = [
      ...(item.companion ? [item.companion.file] : []),
      ...(item.skill?.outputs.map((output) => output.href) ?? []),
    ].filter((file) => file !== card.download && !file.endsWith('.zip'))
    return {
      ...card,
      ...searchRow(item),
      ...(alternatives.length ? { alternatives: [...new Set(alternatives)] } : {}),
    }
  })
  const body = JSON.stringify(rows)
  const version = createHash('sha256').update(body).digest('hex').slice(0, 24)
  return { rows, body, version }
}

let current: ReturnType<typeof createCatalogue> | undefined
export function catalogue() {
  return (current ??= createCatalogue())
}
