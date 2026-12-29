import { fileicon, html, icon, highlight, pageNumber } from './workspaceUI'

// Only fetch a PDF if the case has a public original. Page indices in the
// mini preview point to selected excerpts, not to consecutive pages.
export function mountPdf({ $, doc, index, illustrated = false, update, fallback }) {
  const url = doc.readerUrl || doc.url
  const scope = new AbortController()
  const { signal } = scope
  const view = $('big')
  // The web preview adds a diagram to one page of the original proposal.
  const diagram = doc.readerUrl && doc.pages.find((p) => p.access && p.image)
  let current = doc.readerPage ?? pageNumber(doc.pages[index]),
    scale = 1,
    lib,
    pdf,
    job,
    drawing,
    layer,
    token = 0
  view.dataset.layout = 'original'
  view.dataset.focus = ''
  view.removeAttribute('data-waiting')
  view.innerHTML = `<div class="pdf-scroll scroller" aria-label="${html(doc.file)}" tabindex="0">
    <div class="pdf-sheet" aria-busy="true"><p role="status">Loading page ${current}…</p></div></div>
    <div class="pdf-bottom">
      <button class="square" aria-label="Previous page" disabled>${icon('left')}</button>
      <input aria-label="Page number" type="number" inputmode="numeric" min="1" value="${current}" disabled>
      <span aria-live="polite"></span>
      <button class="square" aria-label="Next page" disabled>${icon('right')}</button>
      <button type="button" class="return-page" hidden>Back</button>
      <button type="button" class="page-edition" hidden></button>
      <a href="${html(url)}#page=${current}" target="_blank" rel="noopener noreferrer" aria-label="Open PDF in new tab">${fileicon('pdf')}<span>Open PDF</span>${icon('external')}</a>
    </div>`
  const area = view.querySelector('.pdf-scroll'),
    sheet = view.querySelector('.pdf-sheet')
  const [prev, next] = view.querySelectorAll('.pdf-bottom button')
  const num = view.querySelector('input'),
    status = view.querySelector('[aria-live]'),
    edition = view.querySelector('.page-edition'),
    original = view.querySelector('a')
  const size = new ResizeObserver(() => {
    const resized = Math.abs(area.clientWidth - width) > 1 ||
      (illustrated && Math.abs(area.clientHeight - height) > 1)
    if (pdf && area.clientWidth && resized) render(false)
  })
  let width = area.clientWidth, height = area.clientHeight
  size.observe(area)
  function close() {
    scope.abort()
    size.disconnect()
    drawing?.cancel()
    layer?.cancel()
    // If the user closes during PDF.js startup, let its worker finish the
    // initial handshake before tearing it down. No further page will render.
    if (job) {
      const destroy = () => job.destroy().catch(() => {})
      job.promise.then(destroy, destroy)
    }
  }
  function unavailable() {
    if (signal.aborted) return
    close()
    fallback()
  }
  function buttons() {
    $('actual').textContent = Math.round(scale * 100) + '%'
    $('smaller').disabled = scale <= 0.5
    $('bigger').disabled = scale >= 4
  }
  function controls() {
    num.value = current
    num.disabled = false
    num.max = pdf.numPages
    prev.disabled = current <= 1
    next.disabled = current >= pdf.numPages
    status.textContent = '/ ' + pdf.numPages
    original.href = url + '#page=' + current
    edition.hidden = !diagram || pageNumber(diagram) !== current || !back.hidden
    edition.textContent = illustrated ? 'Original' : 'Diagram'
  }
  const back = view.querySelector('.return-page')
  const history = []
  function updateBack() {
    back.hidden = !history.length
    if (!back.hidden) back.textContent = '‹ Page ' + history.at(-1).page
  }
  back.onclick = () => {
    const previous = history.pop()
    if (!previous) return
    updateBack()
    jump(previous.page, previous)
  }

  // Render only local page destinations. Never execute PDF actions or external URLs.
  async function attachLinks(source, viewport, stamp) {
    const annotations = await source.getAnnotations({ intent: 'display' })
    if (signal.aborted || stamp !== token) return
    for (const { subtype, dest, rect, contentsObj } of annotations) {
      if (subtype !== 'Link' || !dest || !rect) continue
      const [a, b, c, d] = viewport.convertToViewportRectangle(rect)
      const control = document.createElement('button')
      control.type = 'button'
      control.className = 'pdf-internal'
      control.title = contentsObj?.str || 'Follow document reference'
      control.setAttribute('aria-label', control.title)
      Object.assign(control.style, {
        left: Math.min(a, c) + 'px',
        top: Math.min(b, d) + 'px',
        width: Math.abs(a - c) + 'px',
        height: Math.abs(b - d) + 'px',
      })
      control.onclick = async () => {
        try {
          const target = typeof dest === 'string' ? await pdf.getDestination(dest) : dest
          if (!Array.isArray(target)) return
          const ref = target[0]
          const index = Number.isInteger(ref) ? ref : await pdf.getPageIndex(ref)
          if (signal.aborted || stamp !== token || index < 0 || index >= pdf.numPages) return
          history.push({page: current, x: area.scrollLeft / viewport.width, y: area.scrollTop / viewport.height})
          updateBack()
          const point = target[1]?.name === 'XYZ' ? target[3] : null
          jump(index + 1, { point })
        } catch {
          // A malformed destination should not interrupt reading the current page.
        }
      }
      sheet.append(control)
    }
  }

  const jump = (n, destination) => {
    if (!pdf) return
    n = Math.min(pdf.numPages, Math.max(1, Math.floor(Number(n) || current)))
    if (n === current && !destination) {
      controls()
      return
    }
    illustrated = false
    doc.readerPage = current = n
    controls()
    const match = doc.pages.findIndex((p) => pageNumber(p) === current)
    if (match >= 0) update(match)
    render(true, false, destination)
  }
  async function render(top, focus = false, destination) {
    const stamp = ++token
    if (!pdf || signal.aborted) return
    drawing?.cancel()
    layer?.cancel()
    sheet.setAttribute('aria-busy', 'true')
    width = area.clientWidth
    height = area.clientHeight
    const fx = (area.scrollLeft + area.clientWidth / 2) / area.scrollWidth
    const fy = (area.scrollTop + area.clientHeight / 2) / area.scrollHeight
    try {
      const p = await pdf.getPage(current)
      if (stamp !== token || signal.aborted) return
      const source = p.getViewport({ scale: 1 })
      const bounds = illustrated && diagram?.access.bounds
      // Frame the entire diagram at 100%. Manual zoom still uses the full page.
      const fit = bounds
        ? ((height - 18) * source.width) / (source.height * (bounds[1] - bounds[0]))
        : Infinity
      const w = Math.min(width - (width < 600 ? 16 : 48), 960, fit)
      const viewport = p.getViewport({ scale: (scale * Math.max(w, 200)) / source.width })
      let illustration
      if (bounds) {
        illustration = new Image()
        illustration.alt = diagram.title
        illustration.src = diagram.image
        try {
          await illustration.decode()
        } catch {
          // A failed illustration should still leave the original document usable.
          if (stamp !== token || signal.aborted) return
          illustrated = false
          controls()
          return render(true)
        }
        if (stamp !== token || signal.aborted) return
      }
      sheet.style.width = viewport.width + 'px'
      sheet.style.height = viewport.height + 'px'
      sheet.style.setProperty('--total-scale-factor', String(viewport.scale))
      if (illustration) {
        sheet.replaceChildren(illustration)
        sheet.setAttribute('aria-busy', 'false')
        area.scrollTo({
          left: top ? 0 : area.scrollWidth * fx - area.clientWidth / 2,
          top: top
            ? viewport.height * bounds[0] + parseFloat(getComputedStyle(area).paddingTop) - 9
            : area.scrollHeight * fy - area.clientHeight / 2,
          behavior: 'instant',
        })
        return
      }
      const density = Math.min(
        devicePixelRatio || 1,
        2,
        Math.sqrt(12700000 / (viewport.width * viewport.height)),
        7900 / viewport.height,
      )
      const canvas = document.createElement('canvas')
      canvas.width = Math.floor(viewport.width * density)
      canvas.height = Math.floor(viewport.height * density)
      canvas.setAttribute('aria-hidden', 'true')
      drawing = p.render({ canvas, viewport, transform: [density, 0, 0, density, 0, 0] })
      await drawing.promise
      if (stamp !== token || signal.aborted) return
      const text = document.createElement('div')
      text.className = 'pdf-text'
      sheet.replaceChildren(canvas, text)
      sheet.setAttribute('aria-busy', 'false')
      void attachLinks(p, viewport, stamp).catch(() => {})
      const entry = doc.pages.find((entry) => pageNumber(entry) === current)
      const pos = doc.readerUrl ? undefined : entry?.focus
      if (pos) text.insertAdjacentHTML('beforebegin', highlight(pos))
      area.scrollTo({
        left: top
          ? (area.scrollWidth - area.clientWidth) / 2
          : area.scrollWidth * fx - area.clientWidth / 2,
        top:
          focus && entry?.anchor
            ? viewport.height * entry.anchor - area.clientHeight * 0.17
            : focus && pos
              ? viewport.height * (pos[1] + pos[3] / 2) - area.clientHeight * 0.42
              : top
                ? 0
                : area.scrollHeight * fy - area.clientHeight / 2,
        behavior: 'instant',
      })
      if (destination) {
        if (Number.isFinite(destination.point)) {
          const y = viewport.convertToViewportPoint(0, destination.point)[1]
          area.scrollTop = y - area.clientHeight * 0.2
          if (y > 1) {
            const mark = document.createElement('span')
            mark.className = 'source-line'
            mark.style.top = (y - 2 * viewport.scale) + 'px'
            mark.style.height = (14 * viewport.scale) + 'px'
            sheet.append(mark)
          }
        } else if (destination.y !== undefined) {
          area.scrollLeft = destination.x * viewport.width
          area.scrollTop = destination.y * viewport.height
        }
        area.focus({ preventScroll: true })
      }
      layer = new lib.TextLayer({
        textContentSource: p.streamTextContent(),
        container: text,
        viewport,
      })
      await layer.render().catch(() => {})
    } catch {
      if (stamp === token && !signal.aborted) unavailable()
    }
  }
  edition.onclick = () => {
    illustrated = !illustrated
    controls()
    render(true)
  }
  prev.onclick = () => jump(current - 1)
  next.onclick = () => jump(current + 1)
  num.onfocus = () => num.select()
  num.onchange = () => jump(num.value)
  num.onkeydown = (e) => {
    if (e.key === 'Enter') {
      jump(num.value)
      num.blur()
    }
  }
  $('reader').addEventListener(
    'keydown',
    (event) => {
      if (event.target === num || event.altKey || event.metaKey || event.ctrlKey || event.shiftKey)
        return
      const dir = { ArrowLeft: -1, ArrowRight: 1 }[event.key]
      if (dir && area.scrollWidth <= area.clientWidth + 1) {
        event.preventDefault()
        jump(current + dir)
      }
    },
    { signal },
  )
  async function load() {
    const path = new URL('/assets/pdf/pdf.min.mjs', location.origin).href
    lib = await import(/* webpackIgnore: true */ path)
    if (signal.aborted) return
    lib.GlobalWorkerOptions.workerSrc = '/assets/pdf/pdf.worker.min.mjs'
    job = lib.getDocument({ url, isEvalSupported: false })
    pdf = await job.promise
    if (signal.aborted) return
    current = Math.min(pdf.numPages, current)
    controls()
    render(true, true)
  }
  buttons()
  load().catch(unavailable)
  return {
    dispose: close,
    zoom(n) {
      scale = Math.max(0.5, Math.min(4, n))
      buttons()
      render(false)
      return scale
    },
  }
}
