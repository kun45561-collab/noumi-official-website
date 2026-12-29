// Text is shown as text, never injected as HTML. Switching views preserves
// both the embedded page and the source scroll position for the current file.
export function setupHtmlViews({ root, $, signal, fileById }) {
  const surfaces = [
    [$('inlineTools'), $('preview')],
    [$('readingTools'), $('big')],
  ]
  const cache = new Map()
  let source = false
  function load(url, pre) {
    if (!cache.has(url))
      cache.set(
        url,
        fetch(url, { signal })
          .then((response) => {
            if (!response.ok) throw new Error('Source unavailable')
            return response.text()
          })
          .catch((error) => {
            cache.delete(url)
            throw error
          }),
      )
    pre.textContent = 'Loading source…'
    cache
      .get(url)
      .then((text) => {
        pre.textContent = text
      })
      .catch(() => {
        if (signal.aborted) return
        pre.textContent = 'Source unavailable. '
        const retry = document.createElement('button')
        retry.textContent = 'Try again'
        retry.type = 'button'
        retry.onclick = () => load(url, pre)
        pre.append(retry)
      })
  }
  function syncMode() {
    const doc = fileById()
    for (const [tools, view] of surfaces) {
      const modes = tools.querySelector('.modes')
      if (!modes) continue
      for (const b of modes.children)
        b.setAttribute('aria-pressed', String((b.dataset.mode === 'source') === source))
      let pre = view.querySelector('.html-source')
      if (source && doc.web && !pre) {
        pre = document.createElement('pre')
        pre.className = 'html-source scroller'
        pre.setAttribute('aria-label', 'HTML source')
        pre.tabIndex = 0
        view.append(pre)
        load(doc.url, pre)
      }
      if (pre) pre.hidden = !source
      for (const node of view.children) if (node !== pre) node.inert = source
    }
  }
  root.addEventListener(
    'click',
    (event) => {
      const b = event.target.closest('.doc-tools [data-mode]')
      if (!b) return
      source = b.dataset.mode === 'source'
      syncMode()
    },
    { signal },
  )
  return {
    syncMode,
    reset() {
      source = false
    },
  }
}

// Only controls with an explicit hint use this fast tooltip. Stage titles
// stay in their accessible names and never open a floating label.
export function setupHints(root, hint, signal) {
  let timer, active
  const dismiss = () => {
    clearTimeout(timer)
    hint.hidden = true
    active = null
  }
  const show = (e) => {
    if (
      e.type === 'pointerover' &&
      (e.pointerType !== 'mouse' || !matchMedia('(hover:hover)').matches)
    )
      return
    const control = e.target.closest('[data-hint]')
    if (
      !control ||
      control === active ||
      control.disabled ||
      control.closest('#tabs') ||
      (e.type === 'focusin' && !control.matches(':focus-visible'))
    )
      return
    dismiss()
    if (control.matches('.file,.folder-head,.document-name,.doc-tab-name')) {
      const name = control.querySelector('.file-title>span, .folder-title, span:not(.file-title)')
      if (name && name.scrollWidth <= name.clientWidth) return
    }
    if (control.textContent.trim() === control.dataset.hint) return
    active = control
    timer = setTimeout(() => {
      if (!control.isConnected || !control.getClientRects().length) return dismiss()
      const box = control.getBoundingClientRect()
      hint.textContent = control.dataset.hint
      hint.hidden = false
      const half = hint.offsetWidth / 2 + 6
      hint.style.left = Math.max(half, Math.min(innerWidth - half, box.left + box.width / 2)) + 'px'
      hint.style.top =
        (box.bottom + hint.offsetHeight + 10 < innerHeight
          ? box.bottom + 6
          : box.top - hint.offsetHeight - 6) + 'px'
    }, 75)
  }
  root.addEventListener('focusin', show, { signal })
  root.addEventListener('pointerover', show, { signal })
  for (const name of ['pointerout', 'focusout'])
    root.addEventListener(
      name,
      (e) => {
        if (active && (!(e.relatedTarget instanceof Node) || !active.contains(e.relatedTarget)))
          dismiss()
      },
      { signal },
    )
  root.addEventListener('pointerdown', dismiss, { signal })
  root.addEventListener('keydown', dismiss, { signal })
  root.addEventListener('click', dismiss, { signal })
  window.addEventListener('resize', dismiss, { signal })
  window.addEventListener('scroll', dismiss, { signal, capture: true, passive: true })
  signal.addEventListener('abort', dismiss, { once: true })
  return dismiss
}
