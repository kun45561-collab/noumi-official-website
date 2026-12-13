import type { LibraryExample } from '@/lib/site/usecase-library-examples'

const assets = '/assets/usecases-gallery/assets/icons'
type Connector = { id: string; label: string; icon: string; exampleSource: string }
const gmail = {
  id: 'gmail',
  label: 'Gmail',
  icon: 'gmail.png',
  exampleSource: 'Stakeholder email threads',
}
const drive = {
  id: 'google-drive',
  label: 'Google Drive',
  icon: 'drive.png',
  exampleSource: 'Prior project documents',
}
/** Reduced public examples, from home-usecases/content.json; not a live connection. */
const connectorFixtures: Record<string, Connector[]> = {
  'build-brd': [gmail, drive],
}

export function exampleConnectors(example: LibraryExample) {
  return (connectorFixtures[example.source.home || ''] || []).map((connector) => ({
    ...connector,
    icon: assets + '/' + connector.icon,
  }))
}

const previews = '/assets/se-use-cases/assets/previews'
/** Provenance and actual output excerpts from the Presales Playbook, not an execution log. */
const memoryFixtures: Record<
  number,
  { image: string; source?: string; sourceLabel?: string; caption: string }
> = {
  3: {
    image: 'case-03-memory.png',
    caption: 'Product versions and evidence references appear beside comparison judgments.',
  },
  5: {
    image: 'case-05-memory.png',
    caption: 'The memo opens with a recommendation, supporting reasons and a decision request.',
  },
  7: {
    image: 'case-07-memory.png',
    source: 'go-no-go-recommendation',
    sourceLabel: 'Go/no-go recommendation',
    caption: 'The stakeholder brief applies the recommendation-first structure.',
  },
  9: {
    image: 'case-09-memory.png',
    caption: 'The result carries its planning estimate label and key assumptions.',
  },
  10: {
    image: 'case-10-memory.png',
    source: 'buyer-priority-competitive-comparison',
    sourceLabel: 'Buyer-priority comparison',
    caption: 'Battlecard answers retain versions, evidence and the limits of unconfirmed claims.',
  },
  11: {
    image: 'evaluation/new-slide-08.jpg',
    source: 'presales-roi-model',
    sourceLabel: 'Presales ROI model',
    caption: 'The slide keeps cost and adoption assumptions next to the value estimates.',
  },
}

export function exampleMemory(example: LibraryExample) {
  const fixture = memoryFixtures[example.source.playbook || 0]
  const memory = example.memory
  if (!memory || !fixture || (memory.mode !== 'record' && memory.mode !== 'recall')) return null
  return { ...memory, ...fixture, image: previews + '/' + fixture.image }
}
