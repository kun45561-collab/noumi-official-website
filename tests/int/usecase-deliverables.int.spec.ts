import { existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { expect, it } from 'vitest'
import { getCaseDeliverables, restoreCaseDeliverableLinks } from '@/lib/site/usecase-deliverables'

it.each([
  ['www', 't2fhv8sqk7', '/use-cases-library/files/requirements-package'],
  ['app', 'w8m7z8hno8', '/use-cases-library/files/japanese-documents'],
  ['www', 'yj9af2ftmv', '/use-cases-library/files/german-documents'],
  ['app', 'zz932yasw3', '/compare-pages/assets/v3-proof/Bosch-account-brief.html'],
])('restores the old %s.noumi.ai link from a published guide', (host, code, href) => {
  const savedMarkdown = `[Read the example](https://${host}.noumi.ai/s/${code})`
  expect(restoreCaseDeliverableLinks(savedMarkdown)).toBe(`[Read the example](${href})`)
  if (href.includes('/files/')) {
    const example = getCaseDeliverables(href.split('/').at(-1)!)
    expect(example).toBeDefined()
    const paths = [
      example?.cover.src,
      ...example!.files.flatMap(({ read, download }) => [read, download]),
    ]
    for (const path of paths) {
      if (path) expect(existsSync(resolve('public', path.slice(1))), path).toBe(true)
    }
  } else {
    expect(existsSync(resolve('public', href.slice(1))), href).toBe(true)
  }
})
