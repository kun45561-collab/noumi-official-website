import markup from './markup.json'
import stories from './stories.json'
import { openingFrame } from './openingFrame'
import { productEntry } from './productEntry'
import { InteractiveWorkspace } from './InteractiveWorkspace'
import './headlands.css'
import './workbench.css'

// Only the finished opening frame crosses the server boundary. The full document
// catalogue and the workbench renderer live in the independent browser runtime.
const entry = productEntry('/').replaceAll('&', '&amp;').replaceAll('"', '&quot;')
const hero = openingFrame(markup, stories).replaceAll('{{productEntry}}', () => entry)

export function OfficialHeadlandsHero() {
  return <InteractiveWorkspace html={hero} />
}
