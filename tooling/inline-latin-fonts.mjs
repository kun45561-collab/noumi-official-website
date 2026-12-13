import { readFileSync } from 'node:fs'
import { join } from 'node:path'

// Keep the shared Noto pair and the blog's own Newsreader faces inline.
// About preloads Inter (8) and Funnel Display (1) as cacheable files.
export default function inlineLatinFonts(source) {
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
