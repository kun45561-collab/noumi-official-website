// Rail thumbnails only. The full-screen viewer keeps the original file and fallback.
export function railPreview(src) {
  const match = /^(.*\/case01-case06-versions\/(case01-requirements-matrix-v2|initial-questions))\.(?:png|webp)$/.exec(src)
  if (!match) return null
  const [, base, file] = match
  return {
    sizes: '(max-width: 780px) 75vw, (max-width: 1150px) 58vw, 660px',
    srcset: base + '-720.webp 720w, ' + base + '-1440.webp 1440w',
    first: file === 'case01-requirements-matrix-v2',
  }
}

/** Scoped controller for reviewed local case markup; no iframe/global page mutations. */
export function initializeCaseLayout(root, data) {
  const bindings = new AbortController()
  const listen = (node, event, handler, options) =>
    node.addEventListener(event, handler, { ...options, signal: bindings.signal })
  const dialog = root.querySelector('#se-preview-dialog')
  const modalImage = root.querySelector('#se-modal-image')
  const rail = root.querySelector('#se-preview-rail')
  const prev = root.querySelector('#se-rail-previous'),
    next = root.querySelector('#se-rail-next')
  const modalPrev = root.querySelector('#se-modal-previous'),
    modalNext = root.querySelector('#se-modal-next')
  let opener,
    active = 0,
    modalPages = [],
    modalPage = 0,
    pointer,
    suppressClickUntil = 0,
    scrollTimer,
    mediaFrame,
    disposed = false
  const pages = (output) =>
    output.preview_pages || [
      {
        src: output.preview_url,
        full_src: output.full_preview_url,
        page: 1,
        caption: output.caption,
      },
    ]
  const basename = (output) => output.path.split('/').pop()
  // Reviewed previews ship as WebP siblings; fall back to the original PNG/JPG.
  const optimizedSrc = (src) => (src ? src.replace(/\.(png|jpe?g)(?=$|\?)/i, '.webp') : src)
  const setImageSource = (image, src) => {
    if (!src) return
    const webp = optimizedSrc(src)
    if (data.useProvidedPreviewSources || webp === src) {
      image.src = src
      return
    }
    image.onerror = () => {
      image.onerror = null
      image.removeAttribute('srcset')
      image.src = src
    }
    image.src = webp
  }
  const figures = () => [...rail.querySelectorAll('.preview-page')]
  const position = (i) => figures()[i].offsetLeft - figures()[0].offsetLeft
  const nearest = () =>
    figures().reduce(
      (best, f, i) =>
        Math.abs(position(i) - rail.scrollLeft) < Math.abs(position(best) - rail.scrollLeft)
          ? i
          : best,
      0,
    )
  function sync() {
    active = nearest()
    rail.dataset.active = active
    prev.disabled = active === 0
    next.disabled = active === figures().length - 1
  }
  function moveTo(i, instant = false) {
    const target = Math.max(0, Math.min(figures().length - 1, i))
    rail.scrollTo({
      left: position(target),
      behavior:
        instant || matchMedia('(prefers-reduced-motion:reduce)').matches ? 'instant' : 'smooth',
    })
  }
  function showModalPage(i) {
    modalPage = i
    const page = modalPages[i]
    setImageSource(modalImage, page.full_src || page.src)
    modalImage.alt = `PAGE ${page.page} · ${page.caption}`
    root.querySelector('#se-modal-caption').textContent = modalImage.alt
    modalPrev.hidden = modalNext.hidden = modalPages.length === 1
    const focused = document.activeElement
    modalPrev.disabled = i === 0
    modalNext.disabled = i === modalPages.length - 1
    if (modalPages.length > 1 && dialog.open) {
      if (focused === modalNext && modalNext.disabled) modalPrev.focus({ preventScroll: true })
      if (focused === modalPrev && modalPrev.disabled) modalNext.focus({ preventScroll: true })
    }
    dialog.scrollTop = 0
  }
  function openPreview(output, from, i) {
    opener = from
    modalPages = pages(output)
    const title = output.title ?? basename(output)
    root.querySelector('#se-modal-title').textContent = output.shortTitle ?? title
    root.querySelector('#se-modal-title').title = title
    const original = root.querySelector('#se-modal-original')
    original.hidden = Boolean(output.previewOnly)
    original.href = output.download
    if (typeof output.downloadable === 'boolean') {
      original.toggleAttribute('download', output.downloadable)
      original.textContent = output.downloadable ? 'Download original file' : 'Open original file'
    }
    showModalPage(i)
    dialog.showModal()
    root.querySelector('#se-close-preview').focus({ preventScroll: true })
  }
  const expand =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M8 3H3v5m13-5h5v5M3 16v5h5m8 0h5v-5"/></svg>'
  function selectOutput(index) {
    active = 0
    const output = data.outputs[index],
      items = pages(output)
    root
      .querySelectorAll('[data-choose]')
      .forEach((b) => b.setAttribute('aria-pressed', String(+b.dataset.choose === index)))
    rail.replaceChildren()
    rail.classList.toggle('single-image', items.length === 1)
    prev.hidden = next.hidden = items.length === 1
    items.forEach((page, i) => {
      const figure = document.createElement('figure')
      figure.className = 'preview-page'
      figure.setAttribute('aria-label', `PAGE ${page.page} · ${page.caption}`)
      const button = document.createElement('button')
      button.type = 'button'
      button.className = 'page-image'
      button.setAttribute('aria-label', `Enlarge page ${page.page} · ${page.caption}`)
      const image = document.createElement('img')
      const preview = !data.useProvidedPreviewSources && railPreview(page.src)
      image.loading = preview && preview.first ? 'eager' : 'lazy'
      if (preview) {
        image.sizes = preview.sizes
        image.srcset = preview.srcset
        image.fetchPriority = preview.first ? 'high' : 'low'
        setImageSource(image, page.src)
      } else {
        image.dataset.previewSrc = page.src
      }
      image.decoding = 'async'
      image.alt = figure.getAttribute('aria-label')
      image.draggable = false
      if (page.width && page.height) {
        image.width = page.width
        image.height = page.height
      }
      button.style.setProperty(
        '--page-ratio',
        String(page.width && page.height ? page.width / page.height : 1.414),
      )
      const icon = document.createElement('span')
      icon.className = 'page-expand'
      icon.innerHTML = expand
      button.append(image, icon)
      button.addEventListener('click', () => openPreview(output, button, i))
      const caption = document.createElement('figcaption')
      caption.className = 'page-caption'
      const label = document.createElement('span')
      label.textContent = `PAGE ${page.page} · `
      const text = document.createElement('strong')
      text.textContent = page.caption
      caption.append(label, text)
      figure.append(button, caption)
      rail.append(figure)
    })
    rail.scrollLeft = 0
    sync()
    // Paint the text and dimensioned preview placeholders before requesting images.
    cancelAnimationFrame(mediaFrame)
    mediaFrame = requestAnimationFrame(() => {
      mediaFrame = requestAnimationFrame(() => {
        if (disposed) return
        rail.querySelectorAll('img[data-preview-src]').forEach((image) => {
          setImageSource(image, image.dataset.previewSrc)
          delete image.dataset.previewSrc
        })
      })
    })
  }
  listen(
    rail,
    'scroll',
    () => {
      sync()
      clearTimeout(scrollTimer)
      scrollTimer = setTimeout(() => {
        if (!pointer) moveTo(nearest())
      }, 160)
    },
    { passive: true },
  )
  listen(prev, 'click', () => moveTo(active - 1))
  listen(next, 'click', () => moveTo(active + 1))
  listen(rail, 'keydown', (e) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault()
      moveTo(active + (e.key === 'ArrowRight' ? 1 : -1))
    }
  })
  listen(rail, 'dragstart', (e) => e.preventDefault())
  listen(rail, 'pointerdown', (e) => {
    if ((e.pointerType === 'mouse' && e.button !== 0) || figures().length < 2) return
    pointer = {
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      start: rail.scrollLeft,
      index: active,
      delta: 0,
      dragged: false,
    }
  })
  listen(rail, 'pointermove', (e) => {
    if (!pointer || pointer.id !== e.pointerId) return
    const delta = e.clientX - pointer.x,
      dy = e.clientY - pointer.y
    if (!pointer.dragged && Math.abs(dy) > Math.abs(delta) && Math.abs(dy) > 6) {
      pointer = null
      return
    }
    if (!pointer.dragged && Math.abs(delta) > 6) {
      pointer.dragged = true
      rail.classList.add('dragging')
      rail.setPointerCapture(e.pointerId)
    }
    if (pointer.dragged) {
      e.preventDefault()
      pointer.delta = delta
      rail.scrollLeft = pointer.start - delta
    }
  })
  function release(e) {
    if (!pointer || pointer.id !== e.pointerId) return
    const state = pointer
    pointer = null
    if (state.dragged) {
      suppressClickUntil = Date.now() + 800
      const candidate = nearest()
      const target =
        candidate === state.index && Math.abs(state.delta) > Math.min(60, rail.clientWidth * 0.15)
          ? state.index + (state.delta < 0 ? 1 : -1)
          : candidate
      rail.classList.remove('dragging')
      moveTo(target)
    } else rail.classList.remove('dragging')
    if (rail.hasPointerCapture(e.pointerId)) rail.releasePointerCapture(e.pointerId)
  }
  listen(rail, 'pointerup', release)
  listen(rail, 'pointercancel', release)
  listen(
    rail,
    'click',
    (e) => {
      if (Date.now() < suppressClickUntil) {
        e.preventDefault()
        e.stopImmediatePropagation()
      }
    },
    { capture: true },
  )
  const railObserver = new ResizeObserver(() => moveTo(active, true))
  railObserver.observe(rail)
  const cleanRail = () => {
    disposed = true
    bindings.abort()
    rail.classList.remove('dragging')
    if (dialog.open) dialog.close()
    cancelAnimationFrame(mediaFrame)
    clearTimeout(scrollTimer)
    railObserver.disconnect()
  }
  root
    .querySelectorAll('[data-choose]')
    .forEach((b) => listen(b, 'click', () => selectOutput(+b.dataset.choose)))
  listen(modalPrev, 'click', () => {
    if (modalPage > 0) showModalPage(modalPage - 1)
  })
  listen(modalNext, 'click', () => {
    if (modalPage < modalPages.length - 1) showModalPage(modalPage + 1)
  })
  listen(root.querySelector('#se-close-preview'), 'click', () => dialog.close())
  listen(dialog, 'close', () => {
    if (!disposed && opener?.isConnected) opener.focus({ preventScroll: true })
  })
  listen(dialog, 'click', (event) => {
    if (event.target !== dialog) return
    const rect = dialog.getBoundingClientRect()
    if (
      event.clientX < rect.left ||
      event.clientX > rect.right ||
      event.clientY < rect.top ||
      event.clientY > rect.bottom
    )
      dialog.close()
  })
  listen(dialog, 'keydown', (e) => {
    if (e.key === 'ArrowRight' && modalPage < modalPages.length - 1) {
      e.preventDefault()
      showModalPage(modalPage + 1)
    } else if (e.key === 'ArrowLeft' && modalPage > 0) {
      e.preventDefault()
      showModalPage(modalPage - 1)
    }
  })
  selectOutput(0)
  return cleanRail
}
