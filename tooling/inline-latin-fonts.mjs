import { readFileSync } from 'node:fs'
import { join } from 'node:path'

// The two SC families use the same long Unicode ranges. Put the matching
// declarations inside gzip's 32 KiB window, preserving each family's order.
// Leave an unfamiliar or unpaired font sheet alone.
function pairNotoRanges(source) {
  const rule = /@font-face\s*\{\s*font-family:\s*'Noto (?:Sans|Serif) SC';[^}]*\}/g
  const faces = source.match(rule) ?? []
  const sans = faces.filter((face) => face.includes('Noto Sans SC'))
  const serif = faces.filter((face) => face.includes('Noto Serif SC'))
  const range = (face) => face.match(/unicode-range:\s*([^;]+)/)?.[1]
  if (
    !sans.length ||
    sans.length !== serif.length ||
    sans.some((face, i) => !range(face) || range(face) !== range(serif[i]))
  ) {
    return source
  }
  const pairs = sans.flatMap((face, i) => [face, serif[i]])
  let index = 0
  return source.replace(rule, () => pairs[index++])
}

// Keep the shared Noto pair and the blog's own Newsreader faces inline.
// About preloads Inter (8) and Funnel Display (1) as cacheable files.
export default function inlineLatinFonts(source) {
  if (this.resourcePath === join(this.rootContext, 'public', 'assets', 'fonts', 'fonts.css')) {
    source = pairNotoRanges(source)
  }
  const css = source.replace(
    /url\(['"]?(\/assets\/(?:se-use-cases\/assets\/)?fonts\/(?:font-(?:109|210)|newsreader-latin(?:-italic)?)\.woff2)['"]?\)/g,
    (_, asset) => {
      const filename = join(this.rootContext, 'public', asset)
      this.addDependency(filename)
      return `url("data:font/woff2;base64,${readFileSync(filename).toString('base64')}")`
    },
  )
  return css.replace(/@font-face\s*\{[^}]*\}/g, (face) =>
    face.includes('data:font/woff2;base64,') || /\/assets\/fonts\/font-(?:1|8)\.woff2/.test(face)
      ? face.replace('font-display: swap', 'font-display: block')
      : face,
  )
}
