import { html } from './workspaceUI'

// A fixed aspect ratio reserves the exact space for every page before its image
// loads. Anchor the chosen slide through panel, orientation and zoom changes.
export function mountDeck(view, tools, doc, initial, large, onPage) {
  const tag = large ? 'div' : 'button'
  const selected = !large && doc.preview
  const order = selected || doc.pages.map((_, i) => i)
  const slides = order.map((i) => {
    const slide = doc.pages[i]
    const caption = selected
      ? '<span class="preview-caption">' + html(slide.label + ' · ' + slide.title) + '</span>'
      : ''
    return `<${tag} class="deck-sheet" data-slide="${i}" ${large ? '' : 'type="button" data-zoom="true"'} aria-label="${html(slide.label + '. ' + slide.caption)}">
      <img draggable="false" decoding="async" ${i === initial ? 'fetchpriority="high"' : 'loading="lazy"'} src="${html(slide.image)}" alt="${html(slide.caption)}">
      ${caption}
    </${tag}>`
  })
  view.innerHTML = `<div class="viewport scroller" tabindex="0" role="region" aria-label="${html(doc.label)} slides"><div class="deck-stack">${slides.join('')}</div></div>`
  const area = view.firstElementChild
  const pages = area.firstElementChild.children
  const previous = tools.querySelector('[data-local="prev-slide"]')
  const next = tools.querySelector('[data-local="next-slide"]')
  const indicator = tools.querySelector('.deck-controls span')
  let current
  function select(i) {
    current = i
    previous.disabled = !i
    next.disabled = i === pages.length - 1
    indicator.textContent = order[i] + 1 + ' / ' + doc.pages.length
    indicator.title = selected ? 'Selected slides. Expand to view the full deck.' : ''
    onPage(order[i])
  }
  // Measure from the first sheet, so every slide starts at the same top inset.
  const top = (el) => el.offsetTop - pages[0].offsetTop
  function go(index) {
    if (!pages[index]) return
    select(index)
    area.scrollTop = top(pages[index])
  }
  previous.onclick = () => go(current - 1)
  next.onclick = () => go(current + 1)
  area.addEventListener(
    'scroll',
    () => {
      if (!area.isConnected || !area.clientHeight) return
      const stride = pages[1] && top(pages[1])
      if (!stride) return
      const index = Math.min(pages.length - 1, Math.max(0, Math.round(area.scrollTop / stride)))
      if (index !== current) select(index)
    },
    { passive: true },
  )
  area._step = (step) => go(current + step)
  // The full reader can close on a slide outside the selection. Keep the
  // most recent preview in that case, with its actual slide number.
  area._go = (index) => {
    const target = order.indexOf(index)
    go(target < 0 ? current ?? 0 : target)
  }
  area._layout = () => go(current)
  area._go(initial)
}
