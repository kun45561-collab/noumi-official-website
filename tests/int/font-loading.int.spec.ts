// @vitest-environment node
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { gzipSync } from 'node:zlib'
import { expect, it, vi } from 'vitest'
import inlineLatinFonts from '../../tooling/inline-latin-fonts.mjs'

const rootContext = process.cwd()
const resourcePath = join(rootContext, 'public', 'assets', 'fonts', 'fonts.css')
const load = (source: string, path = resourcePath): string =>
  inlineLatinFonts.call({ rootContext, resourcePath: path, addDependency: vi.fn() }, source)

function families(css: string) {
  const result = new Map<string, string[]>()
  for (const face of css.match(/@font-face\s*\{[^}]*\}/g) ?? []) {
    const name = face.match(/font-family:\s*([^;]+)/)![1]
    result.set(name, [...(result.get(name) ?? []), face])
  }
  return result
}

it('compresses the shared font sheet without changing any face or its precedence', () => {
  const source = readFileSync(resourcePath, 'utf8')
  const original = load(source, 'other.css')
  const paired = load(source)
  expect(families(paired)).toEqual(families(original))
  expect(gzipSync(paired).byteLength).toBeLessThan(gzipSync(original).byteLength)
})

it('leaves unmatched character ranges in their original order', () => {
  const source = readFileSync(resourcePath, 'utf8').replace("'Noto Sans SC'", "'Alternate SC'")
  expect(load(source)).toBe(load(source, 'other.css'))
})
