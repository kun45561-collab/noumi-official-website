import type { ReactNode } from 'react'
import { pageGraph } from '@/lib/site/page-evidence'
import { StructuredData } from '@/components/site/StructuredData'
import { createOfficialMetadata } from '@/lib/site/official-site'

import { CompareContent } from './CompareContent'

const compareFonts = ['/assets/fonts/font-210.woff2', '/assets/fonts/font-109.woff2']

type ComparePageData = {
  description: string
  html: string
  isDetail: boolean
  path: string
  schema: object
  styles: string[]
  title: string
}

export function compareMetadata({ title, description, path, isDetail }: ComparePageData) {
  return createOfficialMetadata({
    title,
    description,
    pathname: path,
    type: isDetail ? 'article' : 'website',
  })
}

// Replace only the explanatory copy. The original chart stays intact on every page.
export function addBenchmarkSummary(html: string) {
  const method =
    'We tested how well each product learned and applied rules for extracting requirements. The 124 cases came from Noumi users and business customers. About 60% involved RFPs. The materials included Excel workbooks, long PDFs, architecture diagrams and handwritten notes. Each product received the same inputs and was scored against the same criteria.'
  const results =
    '<p class="ed-benchmark-summary"><strong class="ed-benchmark-review">Noumi\'s accuracy ranged from 80% to 95% across individual cases.</strong> Approximate scores were 50% for Claude Opus 5.5 and 45% for ChatGPT (GPT-6.2 Astra).</p>'
  const source =
    '<p class="ed-benchmark-source">Evaluated by Noumi in November 2026. Customer materials are confidential.</p>'
  return html
    .replace('<h3>RFP analysis accuracy</h3>', '<h3>Requirements extraction accuracy</h3>')
    .replace('Noumi’s RFP analysis accuracy benchmark', 'Requirements extraction accuracy')
    .replace(
      'The benchmark compares how accurately each tool captures RFP requirements in a requirements matrix and identifies gaps in a technical deviation matrix.</p>',
      method + '</p>' + results + source,
    )
}

export function ComparePage({ data, children }: { data: ComparePageData; children?: ReactNode }) {
  return (
    <>
      {compareFonts.map((href) => (
        <link
          key={href}
          rel="preload"
          href={href}
          as="font"
          type="font/woff2"
          crossOrigin="anonymous"
        />
      ))}
      {data.styles.map((style) => (
        <link
          key={style}
          rel="stylesheet"
          href={`/compare-pages/${style}.css`}
          precedence="default"
        />
      ))}
      <StructuredData data={pageGraph(data.path, data.schema)!} />
      <CompareContent html={addBenchmarkSummary(data.html)} isDetail={data.isDetail}>
        {children}
      </CompareContent>
    </>
  )
}
