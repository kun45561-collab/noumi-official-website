import attachments from './free-library-supplements.json'

type SupplementFile = {
  path: string
  label: string
  role: string
  summary: string
  format: string
  pages: string[]
  pageSizes: [number, number][]
  pageAlts: string[]
  pageLabels: string[]
}

type Supplement = {
  jumpLabel?: string
  copyEmail?: { to: string; subject: string; body: string }
  files?: SupplementFile[]
}

const byResource = attachments as unknown as Partial<Record<string, Supplement>>
export const supplementFor = (slug: string) => byResource[slug]
