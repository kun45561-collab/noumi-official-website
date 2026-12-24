import { icon } from './icons.mjs'
import { makeRows, roll, searchEntries } from './layout.mjs'

/** One instance per route mount. Next retains the global header and footer. */
export function mountGallery(
  root,
  entries,
  initialSlug,
  {
    role,
    query,
    collectionName,
    collectionTitle,
    collectionDescription,
    navigateCategory,
    capture,
  },
) {
  const page = root.closest('.mm-page') || root
  const $ = (selector, scope = page) => scope.querySelector(selector)
  const $$ = (selector, scope = page) => Array.from(scope.querySelectorAll(selector))
  const header = document.querySelector('.site-header')
  const listeners = new AbortController()
  function listen(element, type, callback, options) {
    element.addEventListener(type, callback, { ...options, signal: listeners.signal })
  }
  const oldRestoration = history.scrollRestoration
  const itemBySlug = new Map(entries.map((item) => [item.slug, item]))
  const gallery = $('.mm-gallery')
  const tools = $('.mm-tools')
  const viewer = $('.mm-viewer')
  const frame = $('.mm-frame', viewer)
  const caption = $('.mm-caption', viewer)
  const search = $('input[type="search"]', tools)
  const category = $('select', tools)
  const dice = $('.mm-random', tools)
  const clearSearch = $('.mm-clear', tools)
  const listStatus = $('.mm-list-status')
  const position = $('.mm-position', viewer)
  const feedback = $('.mm-feedback', viewer)
  const retry = $('.mm-retry', viewer)
  const empty = $('.mm-empty')
  const cards = new Map($$('.mm-print', gallery).map((card) => [card.dataset.slug, card]))
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
  const highPriorityImages = new Map()
  const idle = window.requestIdleCallback || ((callback) => window.setTimeout(callback, 250))
  const initialUrl = new URL(location.href)
  const initialOrder = searchEntries(entries, role, query)
  const state = {
    query,
    filtered: initialOrder,
    order: initialOrder,
    rows: [],
    randomGroup: [],
    used: new Set(),
    randomSequence: 0,
    viewSequence: 0,
    highSequence: 0,
    anchor: null,
    active: null,
    requested: null,
    rowNodes: new Map(),
    closingHistory: false,
    queuedOpen: null,
    galleryScroll: 0,
  }
  let copyTimer
  let touchStart
  let resizeFrame
  let lastLayoutWidth = 0
  let layoutGap = 16

  // The existing dataLayer contract stays intact. Only catalog identifiers and
  // aggregate counts go to the official analytics provider, never text or URLs.
  const eventNames = {
    view: 'free_resource_viewed',
    copy_link: 'free_resource_copy_completed',
    copy_caption: 'free_resource_copy_completed',
    download_click: 'free_resource_download_requested',
    search: 'meme_search',
    deep_link_visit: 'meme_deep_link_visit',
  }
  function sendEvent(type, item, extra = {}) {
    const event = {
      event: `meme_${type}`,
      type,
      ...(item && {
        id: item.id,
        slug: item.slug,
        role: item.role,
        batch: item.batch,
        version: item.version,
      }),
      ...extra,
    }
    const name = eventNames[type] || 'official_cta_clicked'
    const placement = extra.placement || (item ? 'meme_viewer' : 'meme_toolbar')
    const isAction = type !== 'view' && type !== 'deep_link_visit' && type !== 'search'
    capture?.(name, {
      content_cluster: 'memes',
      page_type: role === 'all' ? 'meme_library' : 'meme_category',
      source_path: initialUrl.pathname,
      action: 'meme_' + type,
      placement,
      meme_category: extra.category || role,
      ...(isAction && {
        cta_id: extra.feature ? 'meme_' + extra.feature : 'meme_' + type,
        clicked_at: new Date().toISOString(),
      }),
      ...(item && {
        resource_id: item.slug,
        asset_id: item.id,
        asset_subtype: 'meme',
        meme_role: item.role,
        meme_batch: item.batch,
        meme_version: item.version,
      }),
      ...(extra.target_path && { target_path: extra.target_path }),
      ...(extra.result_count !== undefined && { result_count: extra.result_count }),
    })
    window.dataLayer?.push(event)
    window.dispatchEvent(new CustomEvent('noumi:meme-analytics', { detail: event }))
  }

  const counted = new Set()
  const visibility = new Map()
  let viewObserver
  let viewInset = -1
  // The sticky site header and category bar cover different heights on mobile and desktop.
  function alignExposureObserver(inset) {
    if (viewInset === inset) return
    viewInset = inset
    viewObserver?.disconnect()
    viewObserver = new IntersectionObserver(
      (records, observer) => {
        if (observer !== viewObserver) return
        for (const record of records) {
          const info = visibility.get(record.target)
          if (!info) continue
          info.visible = record.isIntersecting && record.intersectionRatio > 0.5
          updateExposure(info)
        }
      },
      { rootMargin: `-${inset}px 0px 0px 0px`, threshold: [0.50001] },
    )
    for (const info of visibility.values()) {
      info.visible = false
      updateExposure(info)
      viewObserver.observe(info.target)
    }
  }

  function updateExposure(info) {
    if (document.hidden || !info.visible || counted.has(info.item.slug)) {
      clearTimeout(info.timer)
      info.timer = null
    } else if (!info.timer) {
      info.timer = setTimeout(() => {
        info.timer = null
        if (
          document.hidden ||
          !info.target.isConnected ||
          !info.visible ||
          counted.has(info.item.slug)
        )
          return
        counted.add(info.item.slug)
        sendEvent('view', info.item, {
          placement: viewer.contains(info.target) ? 'meme_viewer' : 'meme_grid',
        })
      }, 1000)
    }
  }

  function unwatchView(target) {
    const prior = visibility.get(target)
    if (!prior) return
    clearTimeout(prior.timer)
    viewObserver.unobserve(target)
    visibility.delete(target)
  }

  function watchView(target, item) {
    const prior = visibility.get(target)
    if (prior?.item === item || counted.has(item.slug) || !target.isConnected) return
    if (prior) unwatchView(target)
    visibility.set(target, { item, target, visible: false, timer: null })
    viewObserver.observe(target)
  }

  listen(document, 'visibilitychange', () => visibility.forEach(updateExposure))

  function responsiveUrl(item, width) {
    const target = width * (window.devicePixelRatio || 1)
    return item.variants.find((candidate) => candidate.width >= target)?.url || item.src
  }

  function preload(url, priority = 'auto', force = false) {
    if (force) highPriorityImages.delete(url)
    if (highPriorityImages.has(url)) return highPriorityImages.get(url)
    const promise = new Promise((resolve, reject) => {
      const image = new Image()
      image.decoding = 'async'
      image.fetchPriority = priority
      image.onerror = reject
      image.onload = async () => {
        try {
          await image.decode()
          resolve(image)
        } catch (error) {
          reject(error)
        }
      }
      image.src = force ? `${url}?retry=${Date.now()}` : url
    })
    if (highPriorityImages.size >= 24)
      highPriorityImages.delete(highPriorityImages.keys().next().value)
    highPriorityImages.set(url, promise)
    promise.catch(() => highPriorityImages.delete(url))
    return promise
  }

  // Only request images near the viewport. Capture events once for all
  // thumbnails, including those which the HTML parser started loading.
  function thumbState(image, loaded) {
    const card = image.parentElement
    if (!image.classList.contains('mm-thumb') || !card?.isConnected) return
    if (loaded) {
      delete card.dataset.imageError
      watchView(card, itemBySlug.get(card.dataset.slug))
    } else {
      unwatchView(card)
      image.removeAttribute('srcset')
      image.removeAttribute('src')
      card.dataset.imageError = 'true'
    }
  }
  listen(gallery, 'load', ({ target }) => thumbState(target, true), { capture: true })
  listen(gallery, 'error', ({ target }) => thumbState(target, false), { capture: true })

  const nearby = new Set()
  const thumbObserver = new IntersectionObserver(
    (records) => {
      for (const { isIntersecting, target } of records) {
        if (!isIntersecting || !target.isConnected) nearby.delete(target)
        else {
          nearby.add(target)
          loadThumb(target)
        }
      }
    },
    { rootMargin: '40px 0px 68px 0px' },
  )

  function loadThumb(card) {
    const image = card.firstElementChild
    const width = card.clientWidth || gallery.clientWidth
    // A failed request can finish while its card is detached by search.
    // The delegated error listener cannot see it until the card returns.
    if (image.complete && image.hasAttribute('src') && !image.naturalWidth) thumbState(image, false)
    if (image.srcset) {
      const sizes = width + 'px'
      if (image.sizes !== sizes) image.sizes = sizes
      return
    }
    const item = itemBySlug.get(card.dataset.slug)
    const url = responsiveUrl(item, width)
    const prior = image.getAttribute('src')
    if (prior === url) return
    if (prior && image.naturalWidth) {
      const current = item.variants.find((v) => v.url === prior)
      if (current && current.width >= width * (window.devicePixelRatio || 1)) return
      preload(url, 'low')
        .then(() => {
          if (image.getAttribute('src') === prior) image.src = url
        })
        .catch(() => {})
    } else image.src = url
  }

  function setChildren(parent, wanted) {
    let current = parent.firstElementChild
    for (const element of wanted) {
      if (current === element) current = current.nextElementSibling
      else parent.insertBefore(element, current)
    }
    while (current) {
      const next = current.nextElementSibling
      current.remove()
      current = next
    }
  }

  function rowWidth() {
    return gallery.clientWidth || page.clientWidth
  }

  function getGap() {
    return parseFloat(getComputedStyle(page).getPropertyValue('--gap')) || 16
  }

  function newDiv(name) {
    const element = document.createElement('div')
    element.className = name
    return element
  }

  function recalculateRows() {
    if (!lastLayoutWidth) lastLayoutWidth = rowWidth()
    const start = state.randomGroup.length ? state.order.indexOf(state.randomGroup[0]) : 0
    const width = lastLayoutWidth
    const gap = layoutGap
    state.rows = [
      ...makeRows(state.order.slice(0, start), width, gap),
      ...makeRows(state.order.slice(start), width, gap, state.randomGroup.length),
    ]
  }

  function renderGallery(rebuildRows = false) {
    if (rebuildRows) recalculateRows()
    const next = new Map()
    const wanted = []
    const width = lastLayoutWidth
    const previousActive = document.activeElement

    // Keep every row above the opening row intact. The rest of the feed
    // scrolls beside the viewer in document flow, without a nested scroller.
    const anchorRow = state.anchor
      ? state.rows.findIndex((row) => row.items.some((item) => item.slug === state.anchor))
      : -1
    const split = width >= 760 && anchorRow >= 0
    for (const [index, group] of state.rows.entries()) {
      const openBeside = split && index === anchorRow
      const { random } = group
      const key = `${random ? 'random' : 'row'}:${group.items.map((item) => item.slug).join(',')}`
      let row = state.rowNodes.get(key)
      if (!row) row = newDiv('mm-row')
      next.set(key, row)
      const items = openBeside
        ? state.order.slice(state.order.indexOf(group.items[0]))
        : group.items
      const anchor = index === anchorRow ? itemBySlug.get(state.anchor) : null
      const side = items.filter((item) => item !== anchor)
      const names = ['mm-row']
      if (items.length === 1) names.push('mm-row-single')
      if (random && !openBeside) names.push('mm-row-random')
      const rowClass = names.join(' ')
      if (row.className !== rowClass) row.className = rowClass
      const visibleCards = side.map((item) => cards.get(item.slug))

      for (const item of items) {
        const card = cards.get(item.slug)
        const expanded = String(item === anchor)
        if (card.getAttribute('aria-expanded') !== expanded)
          card.setAttribute('aria-expanded', expanded)
        if (item === anchor) {
          unwatchView(card)
        }
      }

      if (openBeside && visibleCards.length) {
        row.classList.add('mm-expanded-row')
        const sidebar = $('.mm-side', row) || newDiv('mm-side')
        setChildren(sidebar, visibleCards)
        setChildren(row, [viewer, sidebar])
        wanted.push(row)
        break
      } else if (anchor) {
        const container = row.parentElement?.classList.contains('mm-expanded-stack')
          ? row.parentElement
          : newDiv('mm-expanded-stack mm-row')
        setChildren(row, visibleCards)
        setChildren(container, visibleCards.length ? [viewer, row] : [viewer])
        wanted.push(container)
      } else {
        setChildren(row, visibleCards)
        wanted.push(row)
      }
    }

    setChildren(gallery, wanted)
    state.rowNodes = next
    for (const target of visibility.keys()) {
      if (!target.isConnected) unwatchView(target)
    }
    for (const item of state.order) {
      const card = cards.get(item.slug)
      if (!card.isConnected) continue
      const image = card.firstElementChild
      if (image.naturalWidth) watchView(card, item)
    }
    if (
      previousActive instanceof HTMLElement &&
      previousActive.isConnected &&
      previousActive !== document.body &&
      document.activeElement !== previousActive &&
      gallery.contains(previousActive)
    ) {
      previousActive.focus({ preventScroll: true })
    }
  }

  function visibleTop(rect) {
    return (
      rect &&
      rect.bottom > tools.getBoundingClientRect().bottom &&
      rect.top < window.innerHeight - 8
    )
  }

  function anchorScreenPosition(element, offset = 0) {
    if (!element?.isConnected) return null
    return { element, top: element.getBoundingClientRect().top + offset }
  }

  function restoreScreenPosition(saved, element = saved?.element) {
    if (!saved || !element?.isConnected) return
    const delta = element.getBoundingClientRect().top - saved.top
    if (Math.abs(delta) > 0.5) window.scrollBy({ top: delta, behavior: 'instant' })
  }

  function urlFor(slug) {
    const url = new URL(initialUrl.pathname, location.origin)
    if (slug) url.searchParams.set('meme', slug)
    return url
  }

  function setCurrentEntry(slug, method) {
    if (method === 'popstate') return
    const url = new URL(location.href)
    if (slug) url.searchParams.set('meme', slug)
    else url.searchParams.delete('meme')
    const data = { ...history.state }
    if (slug && data.noumiInlineMeme) data.noumiInlineMeme = state.anchor
    if (url.href === location.href && data.noumiInlineMeme === history.state?.noumiInlineMeme)
      return
    if (slug && !new URL(location.href).searchParams.has('meme')) {
      history.pushState({ ...data, noumiInlineMeme: state.anchor }, '', url.href)
    } else {
      history.replaceState(data, '', url.href)
    }
  }

  function writeShareMetadata(item) {
    const title = item ? `${item.title} | ${collectionName} by Noumi` : collectionTitle
    const description = item?.hook || collectionDescription
    const image = new URL(
      item?.downloadSrc || '/assets/memes/final-project-cat.webp',
      location.origin,
    ).href
    const url = urlFor(item?.slug).href
    document.title = title
    for (const [selector, content] of [
      ['meta[name="description"]', description],
      ['meta[property="og:title"]', title],
      ['meta[property="og:description"]', description],
      ['meta[property="og:url"]', url],
      ['meta[property="og:image"]', image],
      [
        'meta[property="og:image:alt"]',
        item?.alt || 'A black cat with coffee and a smoking project folder.',
      ],
      ['meta[name="twitter:title"]', title],
      ['meta[name="twitter:description"]', description],
      ['meta[name="twitter:image"]', image],
      [
        'meta[name="twitter:image:alt"]',
        item?.alt || 'A black cat with coffee and a smoking project folder.',
      ],
    ]) {
      document.querySelector(selector)?.setAttribute('content', content)
    }
    for (const [key, value] of [
      ['width', item?.width || 900],
      ['height', item?.height || 400],
    ]) {
      document
        .querySelector('meta[property="og:image:' + key + '"]')
        ?.setAttribute('content', String(value))
    }
  }

  function updatePosition() {
    const index = state.order.indexOf(state.active)
    position.textContent = `${Math.max(0, index + 1)} / ${state.order.length}`
    for (const button of $$('[data-step]', viewer)) button.hidden = state.order.length <= 1
  }

  function currentVisual() {
    return $('img', frame)
  }

  function cloneVisual(item, src) {
    const image = new Image(item.width, item.height)
    image.alt = item.alt
    image.decoding = 'async'
    image.src = src
    return image
  }

  function displayVisual(item, src, transition = false) {
    const image = cloneVisual(item, src)
    const previous = currentVisual()
    if (previous) unwatchView(previous)
    frame.replaceChildren(image)
    delete frame.dataset.pending
    viewer.removeAttribute('aria-busy')
    if (image.naturalWidth) watchView(image, item)
    else image.addEventListener('load', () => watchView(image, item), { once: true })
    if (transition && image.animate && !reducedMotion.matches) {
      image.animate([{ opacity: 0.82 }, { opacity: 1 }], { duration: 145, easing: 'ease-out' })
    }
  }

  function updateControls(item) {
    clearTimeout(copyTimer)
    feedback.textContent = ''
    retry.hidden = true
    $('.mm-copy-fallback', viewer).hidden = true
    for (const button of $$('[data-copy]', viewer)) {
      delete button.dataset.copied
      button.innerHTML = icon(button.dataset.copy === 'link' ? 'link' : 'copy')
    }
    caption.textContent = item.hook
    viewer.setAttribute('aria-label', `Meme viewer: ${item.title}`)
    updatePosition()
    const download = $('.mm-download', viewer)
    download.href = item.downloadSrc
    download.download = `${item.id.replace(/[^a-z0-9_-]/gi, '')}-${item.slug}.png`
    const share = urlFor(item.slug).href
    $('[data-platform="linkedin"]', viewer).href =
      `https://www.linkedin.com/sharing/share-offsite/?${new URLSearchParams({ url: share })}`
    $('[data-platform="x"]', viewer).href =
      `https://twitter.com/intent/tweet?${new URLSearchParams({ text: item.hook, url: share })}`
  }

  function idleNeighbors(item, token) {
    if (navigator.connection?.saveData || state.order.length < 2) return
    idle(() => {
      if (token !== state.highSequence || state.active !== item || state.requested !== item) return
      const index = state.order.indexOf(item)
      const neighbors = new Set([
        state.order[(index + 1) % state.order.length],
        state.order[(index - 1 + state.order.length) % state.order.length],
      ])
      const width = frame.clientWidth || gallery.clientWidth
      for (const other of neighbors) preload(responsiveUrl(other, width), 'low').catch(() => {})
    })
  }

  async function upgradeVisual(item, force = false) {
    const token = ++state.highSequence
    const width = frame.clientWidth || gallery.clientWidth
    const url = responsiveUrl(item, width)
    const current = currentVisual()
    if (
      !force &&
      current?.src.split('?')[0] === new URL(url, document.baseURI).href &&
      current.complete &&
      current.naturalWidth
    ) {
      idleNeighbors(item, token)
      return
    }
    try {
      const image = await preload(url, 'high', force)
      if (token !== state.highSequence || state.active !== item || state.requested !== item) return
      displayVisual(item, image.getAttribute('src'))
      feedback.textContent = ''
      retry.hidden = true
      idleNeighbors(item, token)
    } catch {
      if (token !== state.highSequence || state.active !== item) return
      delete frame.dataset.pending
      viewer.removeAttribute('aria-busy')
      feedback.textContent = currentVisual() ? 'Full-size image unavailable.' : 'Image unavailable.'
      retry.hidden = false
    }
  }

  function updateViewer(item, src, method, transition) {
    if (state.active) delete cards.get(state.active.slug).dataset.viewing
    state.active = item
    state.requested = item
    cards.get(item.slug).dataset.viewing = 'true'
    frame.style.setProperty('--viewer-ratio', item.width / item.height)
    if (src) displayVisual(item, src, transition)
    else {
      const previous = currentVisual()
      if (previous) unwatchView(previous)
      frame.replaceChildren()
      frame.dataset.pending = 'true'
      viewer.setAttribute('aria-busy', 'true')
      const sequence = state.viewSequence
      const previewUrl = responsiveUrl(item, Math.min(360, rowWidth()))
      preload(previewUrl, 'high')
        .then((image) => {
          if (sequence !== state.viewSequence || state.active !== item || currentVisual()) return
          displayVisual(item, image.getAttribute('src'))
          if (retry.hidden) feedback.textContent = ''
        })
        .catch(() => {})
    }
    updateControls(item)
    if (!src) feedback.textContent = 'Loading image…'
    setCurrentEntry(item.slug, method)
    writeShareMetadata(item)
    if (method === 'user') {
      sendEvent(transition ? 'switch' : 'open', item, {
        placement: transition ? 'meme_viewer' : 'meme_grid',
      })
    }
  }

  function openAt(item, method = 'user') {
    if (state.closingHistory) {
      state.queuedOpen = { item, method }
      return
    }
    const card = cards.get(item.slug)
    const preview = $('.mm-thumb', card)
    const src = preview?.naturalWidth ? preview.currentSrc || preview.getAttribute('src') : null
    const savedAnchor =
      method === 'popstate' ? itemBySlug.get(history.state?.noumiInlineMeme) : null
    const opening = state.order.includes(savedAnchor) ? savedAnchor : item
    const openingCard = cards.get(opening.slug)
    const toolbarBottom = (parseFloat(getComputedStyle(tools).top) || 0) + tools.offsetHeight

    // Selecting a thumbnail in the rail is a slide change. Clicking another
    // grid row (including on phones) starts a new reading position instead.
    if (state.anchor && (card.closest('.mm-side') || state.anchor === opening.slug)) {
      if (item !== state.active || item !== state.requested) {
        state.viewSequence++
        state.highSequence++
        updateViewer(item, src, method, true)
        upgradeVisual(item)
      }
      // At the end of the rail the sticky panel can have scrolled past the bar.
      if (viewer.getBoundingClientRect().top < toolbarBottom - 1)
        restoreScreenPosition({ element: viewer, top: toolbarBottom })
      viewer.focus({ preventScroll: true })
      return
    }

    const before = openingCard?.isConnected ? openingCard.getBoundingClientRect() : null
    if (state.anchor) {
      resetPendingView()
      renderGallery()
      // Removing the old mobile viewer changes the new card's document Y.
      if (before) restoreScreenPosition({ element: openingCard, top: before.top })
    }
    state.galleryScroll = window.scrollY
    state.viewSequence++
    state.highSequence++
    state.anchor = opening.slug
    viewer.hidden = false
    updateViewer(item, src, method, false)
    renderGallery()
    // A cached image can finish before its viewer joins the document.
    const openedImage = currentVisual()
    if (openedImage?.naturalWidth) watchView(openedImage, item)

    updateLayoutMetrics()
    const row = viewer.parentElement
    if (method === 'direct' || !visibleTop(before)) {
      restoreScreenPosition({ element: row, top: toolbarBottom })
    } else {
      // Preserve the row's screen position unless the toolbar clips the image
      // or the navigation would be below the fold. Never scroll to the grid origin.
      const { top } = viewer.getBoundingClientRect()
      const navBottom = $('.mm-nav', viewer).getBoundingClientRect().bottom
      if (top < toolbarBottom - 1) {
        restoreScreenPosition({ element: viewer, top: toolbarBottom })
      } else if (navBottom > window.innerHeight) {
        const bottom = $('.mm-viewer-controls', viewer).getBoundingClientRect().bottom
        const reveal = Math.min(top - toolbarBottom, bottom - window.innerHeight + 10)
        if (reveal > 0) window.scrollBy({ top: reveal, behavior: 'instant' })
      }
    }
    viewer.focus({ preventScroll: true })
    upgradeVisual(item)
  }

  async function step(delta, force = false) {
    if (!state.active || state.order.length < 2) return
    const index = state.order.indexOf(state.requested || state.active)
    const next = state.order[(index + delta + state.order.length) % state.order.length]
    const sequence = ++state.viewSequence
    state.highSequence++
    state.requested = next
    if (next === state.active && currentVisual()) {
      delete frame.dataset.pending
      viewer.removeAttribute('aria-busy')
      feedback.textContent = ''
      retry.hidden = true
      return
    }

    const preview = $('.mm-thumb', cards.get(next.slug))
    if (preview?.naturalWidth && !force) {
      updateViewer(next, preview.currentSrc || preview.getAttribute('src'), 'user', true)
      upgradeVisual(next)
      return
    }

    const url = responsiveUrl(next, frame.clientWidth || gallery.clientWidth)
    frame.dataset.pending = 'true'
    viewer.setAttribute('aria-busy', 'true')
    feedback.textContent = 'Loading image…'
    retry.hidden = true
    try {
      const image = await preload(url, 'high', force)
      if (sequence !== state.viewSequence) return
      updateViewer(next, image.getAttribute('src'), 'user', true)
      idleNeighbors(next, state.highSequence)
    } catch {
      if (sequence !== state.viewSequence) return
      delete frame.dataset.pending
      viewer.removeAttribute('aria-busy')
      feedback.textContent = 'Couldn’t load that image.'
      retry.hidden = false
    }
  }

  function resetPendingView() {
    state.viewSequence++
    state.highSequence++
    if (state.active) delete cards.get(state.active.slug).dataset.viewing
    state.active = null
    state.requested = null
    state.anchor = null
    state.queuedOpen = null
    viewer.hidden = true
    viewer.removeAttribute('aria-busy')
    const visual = currentVisual()
    if (visual) unwatchView(visual)
    delete frame.dataset.pending
    frame.replaceChildren()
    clearTimeout(copyTimer)
  }

  function closeGalleryView({ focus = true, restore = true } = {}) {
    if (!state.anchor) return
    const previous = cards.get(state.anchor)
    resetPendingView()
    renderGallery()
    if (restore) window.scrollTo({ top: state.galleryScroll, behavior: 'instant' })
    if (focus && previous?.isConnected) previous.focus({ preventScroll: true })
    writeShareMetadata(null)
  }

  function closeAddress() {
    if (!new URL(location.href).searchParams.has('meme') || state.closingHistory) return
    if (history.state?.noumiInlineMeme && !state.closingHistory) {
      state.closingHistory = true
      history.back()
    } else {
      setCurrentEntry(null, 'user')
    }
  }

  function close({ focus = true, restore = true } = {}) {
    closeGalleryView({ focus, restore })
    closeAddress()
  }

  function refreshFilters() {
    clearSearch.hidden = !state.query
    dice.disabled = state.filtered.length < 2
    listStatus.textContent = `${state.filtered.length} ${state.filtered.length === 1 ? 'meme' : 'memes'}`
    empty.hidden = state.filtered.length > 0
  }

  // Avoid forcing layout on each keystroke when the gallery is still
  // below the toolbar. A scroll event updates this before the next paint.
  let hasScrolled = window.scrollY > 0
  listen(
    window,
    'scroll',
    () => {
      hasScrolled = window.scrollY > 0
    },
    { passive: true },
  )

  function filter(query) {
    if (
      query === state.query &&
      !state.randomGroup.length &&
      !state.anchor &&
      !dice.hasAttribute('aria-busy')
    )
      return
    state.randomSequence++
    state.queuedOpen = null
    dice.removeAttribute('aria-busy')
    closeGalleryView({ focus: false, restore: false })
    closeAddress()
    state.query = query
    if (
      hasScrolled &&
      gallery.getBoundingClientRect().top < tools.getBoundingClientRect().bottom - 2
    )
      restoreScreenPosition({ element: gallery, top: tools.getBoundingClientRect().bottom })
    state.filtered = searchEntries(entries, role, query)
    const unchanged =
      !state.randomGroup.length &&
      state.filtered.length === state.order.length &&
      state.filtered.every((item, index) => item === state.order[index])
    state.order = state.filtered
    state.randomGroup = []
    state.used = new Set()
    if (search.value !== query) search.value = query
    if (unchanged) {
      clearSearch.hidden = !state.query
      return
    }
    refreshFilters()
    renderGallery(true)
  }

  async function shuffle() {
    if (dice.disabled) return
    if (state.anchor) closeGalleryView({ focus: false, restore: true })
    closeAddress()
    const sequence = ++state.randomSequence
    dice.setAttribute('aria-busy', 'true')
    await new Promise((resolve) => requestAnimationFrame(resolve))
    if (sequence !== state.randomSequence) return
    const top = tools.getBoundingClientRect().bottom
    const visible = [...gallery.children].findIndex(
      (row) => row.getBoundingClientRect().bottom > top + 4,
    )
    const first = Math.max(0, visible)
    const previousRows = state.rows.slice(0, first).flatMap((row) => row.items)
    const current = state.rows[first]?.items ?? []
    // Draw below the reader's position when enough choices remain. Keep the
    // previous rows in the same order, even on consecutive rolls mid-page.
    const pool = state.order.slice(previousRows.length)
    const candidates = pool.length >= 6 ? pool : state.filtered
    const choice = roll(candidates, state.randomGroup, state.used, current)
    const startingScroll = window.scrollY
    const width = rowWidth()
    const mobileStrip = window.matchMedia('(max-width: 1014px)').matches
    const total = choice.group.reduce((sum, item) => sum + item.width / item.height, 0)
    try {
      await Promise.all(
        choice.group.map((item) => {
          const cardWidth = mobileStrip
            ? Math.min(width * 0.73, 440)
            : ((width - getGap() * (choice.group.length - 1)) * (item.width / item.height)) / total
          return preload(responsiveUrl(item, cardWidth), 'high')
        }),
      )
      if (sequence !== state.randomSequence) return
      const oldPositions = new Map(
        choice.group.map((item) => [item, cards.get(item.slug).getBoundingClientRect()]),
      )
      state.randomGroup = choice.group
      state.used = choice.used
      const group = new Set(state.randomGroup)
      // A slower image request must not drag the reader back after they scroll.
      const moved = Math.abs(window.scrollY - startingScroll) > 30
      const anchorIndex = moved
        ? [...gallery.children].findIndex(
            (row) => row.getBoundingClientRect().bottom > tools.getBoundingClientRect().bottom + 4,
          )
        : first
      const before = moved
        ? state.rows.slice(0, Math.max(0, anchorIndex)).flatMap((row) => row.items)
        : previousRows
      const prefix = before.filter((item) => !group.has(item))
      const placed = new Set([...prefix, ...state.randomGroup])
      state.order = [
        ...prefix,
        ...state.randomGroup,
        ...state.filtered.filter((item) => !placed.has(item)),
      ]
      renderGallery(true)
      const strip = $('.mm-row-random', gallery)
      if (strip) {
        strip.scrollLeft = 0
        if (
          prefix.length ||
          strip.getBoundingClientRect().top < tools.getBoundingClientRect().bottom - 2
        )
          restoreScreenPosition({ element: strip, top: tools.getBoundingClientRect().bottom })
        for (const item of state.randomGroup) loadThumb(cards.get(item.slug))
      }
      if (!reducedMotion.matches) {
        for (const item of state.randomGroup) {
          const element = cards.get(item.slug)
          const before = oldPositions.get(item)
          const after = element.getBoundingClientRect()
          if (!visibleTop(after)) continue
          const distance = visibleTop(before)
            ? Math.max(-52, Math.min(52, before.left - after.left))
            : 12
          element.animate?.(
            [
              { opacity: 0.66, transform: `translateX(${distance}px)` },
              { opacity: 1, transform: 'none' },
            ],
            { duration: 145, easing: 'ease-out' },
          )
        }
      }
      sendEvent('shuffle', null, { result_count: choice.group.length })
      listStatus.textContent = `${choice.group.length} shuffled. ${state.order.length} memes total.`
    } catch {
      if (sequence === state.randomSequence)
        listStatus.textContent = 'Couldn’t load a new group. Try shuffling again.'
    } finally {
      if (sequence === state.randomSequence) dice.removeAttribute('aria-busy')
    }
  }

  async function copyText(value) {
    if (navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(value)
        return true
      } catch {
        /* The synchronous clipboard path may still be available. */
      }
    }
    const prior = document.activeElement
    const input = document.createElement('textarea')
    input.className = 'mm-sr'
    input.style.position = 'fixed'
    input.style.top = '0'
    input.value = value
    input.readOnly = true
    document.body.append(input)
    input.focus({ preventScroll: true })
    input.select()
    let copied = false
    try {
      copied = document.execCommand?.('copy') || false
    } catch {
      /* The viewer provides manual copying. */
    }
    input.remove()
    if (prior instanceof HTMLElement) prior.focus({ preventScroll: true })
    return copied
  }

  async function copyItem(button) {
    const item = state.active
    if (!item) return
    const kind = button.dataset.copy
    const value = kind === 'link' ? urlFor(item.slug).href : item.hook
    const success = await copyText(value)
    if (success) sendEvent(`copy_${kind}`, item)
    if (state.active !== item || viewer.hidden) return
    const fallback = $('.mm-copy-fallback', viewer)
    fallback.hidden = success
    clearTimeout(copyTimer)
    if (success) {
      for (const other of $$('[data-copy]', viewer)) {
        delete other.dataset.copied
        other.innerHTML = icon(other.dataset.copy === 'link' ? 'link' : 'copy')
      }
      button.dataset.copied = 'true'
      button.innerHTML = icon('check')
      feedback.textContent = kind === 'link' ? 'Link copied.' : 'Caption copied.'
      copyTimer = setTimeout(() => {
        if (state.active !== item) return
        delete button.dataset.copied
        button.innerHTML = icon(kind === 'link' ? 'link' : 'copy')
        feedback.textContent = ''
      }, 1800)
    } else {
      const input = $('input', fallback)
      feedback.textContent = 'Clipboard unavailable.'
      $('label', fallback).textContent =
        kind === 'link' ? 'Select and copy this link' : 'Select and copy this caption'
      input.value = value
      input.focus({ preventScroll: true })
      input.select()
    }
  }

  function onPopState() {
    if (location.pathname !== initialUrl.pathname) return
    const queued = state.queuedOpen
    state.closingHistory = false
    state.queuedOpen = null
    const slug = new URL(location.href).searchParams.get('meme')
    const item = itemBySlug.get(slug)

    if (!item) {
      closeGalleryView()
      if (slug) setCurrentEntry(null, 'invalid')
      if (queued) openAt(queued.item, queued.method)
      return
    }
    if (queued) {
      openAt(queued.item, queued.method)
      return
    }
    if (!state.order.includes(item)) {
      state.query = ''
      state.filtered = entries
      state.order = entries
      state.randomGroup = []
      state.used = new Set()
      search.value = ''
      refreshFilters()
      renderGallery(true)
    }
    openAt(item, 'popstate')
  }

  function selectRole(nextRole) {
    if (nextRole === role) filter(state.query)
    else {
      const link = $$('a[data-role]', tools).find((node) => node.dataset.role === nextRole)
      if (link) sendEvent('category', null, { category: nextRole, target_path: link.pathname })
      navigateCategory(nextRole, state.query)
    }
  }

  listen(tools, 'click', (event) => {
    const link = event.target.closest('a[data-role]')
    if (
      !link ||
      event.defaultPrevented ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey ||
      event.button !== 0
    )
      return
    event.preventDefault()
    selectRole(link.dataset.role)
  })
  listen(category, 'change', () => selectRole(category.value))
  let searchTimer
  function reportSearch() {
    if (!searchTimer) return
    clearTimeout(searchTimer)
    searchTimer = null
    if (state.query.trim()) sendEvent('search', null, { result_count: state.filtered.length })
  }
  listen(search, 'input', () => {
    filter(search.value)
    clearTimeout(searchTimer)
    searchTimer = setTimeout(reportSearch, 500)
  })
  listen(search, 'blur', reportSearch)
  listen(clearSearch, 'click', () => {
    filter('')
    search.focus({ preventScroll: true })
  })
  listen(dice, 'click', shuffle)
  listen($('[data-reset]'), 'click', () => {
    filter('')
    search.focus({ preventScroll: true })
  })

  listen(gallery, 'click', (event) => {
    const card = event.target.closest('.mm-print')
    if (
      !card ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey ||
      event.button !== 0
    )
      return
    event.preventDefault()
    openAt(itemBySlug.get(card.dataset.slug))
  })

  listen(viewer, 'click', (event) => {
    const target = event.target.closest('button, a')
    if (!target) return
    if (target.classList.contains('mm-close')) close()
    if (target.classList.contains('mm-retry') && state.active) {
      if (state.requested !== state.active) step(0, true)
      else upgradeVisual(state.active, true)
    }
    if (target.dataset.step) step(Number(target.dataset.step))
    if (target.dataset.copy) copyItem(target)
    if (target.classList.contains('mm-download') && state.active)
      sendEvent('download_click', state.active)
    if (target.dataset.platform && state.active)
      sendEvent(`share_${target.dataset.platform}_click`, state.active)
  })

  listen(viewer, 'keydown', (event) => {
    if (
      event.metaKey ||
      event.ctrlKey ||
      event.altKey ||
      event.shiftKey ||
      event.target.matches('input, textarea')
    )
      return
    if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
      event.preventDefault()
      step(event.key === 'ArrowRight' ? 1 : -1)
    }
  })

  function rememberTouch(event) {
    if (event.touches.length !== 1) {
      touchStart = null
      return
    }
    const { clientX, clientY, identifier } = event.touches[0]
    touchStart = { clientX, clientY, identifier }
  }
  listen(frame, 'touchstart', rememberTouch, { passive: true })
  listen(
    frame,
    'touchmove',
    (event) => {
      if (event.touches.length > 1) touchStart = null
    },
    { passive: true },
  )
  listen(
    frame,
    'touchcancel',
    () => {
      touchStart = null
    },
    { passive: true },
  )
  listen(
    frame,
    'touchend',
    (event) => {
      const original = touchStart
      touchStart = null
      if (!original || event.touches.length || (window.visualViewport?.scale || 1) > 1.01) return
      const touch = Array.from(event.changedTouches).find(
        ({ identifier }) => identifier === original.identifier,
      )
      if (!touch) return
      const x = touch.clientX - original.clientX
      const y = touch.clientY - original.clientY
      if (Math.abs(x) > 55 && Math.abs(x) > Math.abs(y) * 1.5) step(x < 0 ? 1 : -1)
    },
    { passive: true },
  )

  listen(page, 'click', (event) => {
    const feature = event.target.closest('[data-library-link]')?.dataset.libraryLink
    if (feature)
      sendEvent('library_link_click', null, {
        feature,
        placement: 'meme_footer',
        target_path: event.target.closest('[data-library-link]').pathname,
      })
    if (
      state.anchor &&
      // The copy command can replace its SVG before this click bubbles.
      !event
        .composedPath()
        .some(
          (node) =>
            node instanceof Element &&
            node.matches('a, button, input, select, label, .mm-viewer, .mm-tools'),
        )
    )
      close({ focus: false })
  })

  listen(document, 'keydown', (event) => {
    if (event.key === 'Escape' && state.anchor) {
      event.preventDefault()
      close()
    }
  })
  listen(window, 'popstate', onPopState)

  function updateLayoutMetrics() {
    const barHeight = tools.offsetHeight
    const headerHeight =
      header?.getBoundingClientRect().height ?? (parseFloat(getComputedStyle(tools).top) || 0)
    alignExposureObserver(Math.ceil(headerHeight + barHeight))
    page.style.setProperty('--mm-tools-height', barHeight + 'px')
    if (!viewer.hidden) gallery.style.setProperty('--mm-viewer-height', viewer.offsetHeight + 'px')
    if (header) page.style.setProperty('--mm-header', headerHeight + 'px')
  }
  lastLayoutWidth = rowWidth()
  layoutGap = getGap()
  updateLayoutMetrics()
  const resizeObserver = new ResizeObserver(() => {
    updateLayoutMetrics()
    const width = rowWidth()
    if (width === lastLayoutWidth) return
    lastLayoutWidth = width
    layoutGap = getGap()
    cancelAnimationFrame(resizeFrame)
    resizeFrame = requestAnimationFrame(() => {
      const activePosition =
        state.anchor && visibleTop(viewer.getBoundingClientRect())
          ? anchorScreenPosition(viewer)
          : null
      renderGallery(true)
      if (activePosition) restoreScreenPosition(activePosition, viewer)
      for (const card of nearby) if (card.isConnected) loadThumb(card)
      if (state.active && state.active === state.requested) upgradeVisual(state.active)
    })
  })
  resizeObserver.observe(page)
  resizeObserver.observe(tools)
  resizeObserver.observe(viewer)
  if (header) resizeObserver.observe(header)
  history.scrollRestoration = 'manual'
  for (const card of cards.values()) thumbObserver.observe(card)
  const sourceRows = $$('.mm-row', gallery)
  for (const row of sourceRows) {
    const key = $$('.mm-print', row)
      .map((card) => card.dataset.slug)
      .join(',')
    state.rowNodes.set(`row:${key}`, row)
  }
  refreshFilters()
  renderGallery(true)

  const initial = itemBySlug.get(initialSlug)
  if (initial) {
    if (!state.order.includes(initial)) {
      state.query = ''
      state.filtered = entries
      state.order = entries
      search.value = ''
      refreshFilters()
    }
    // Ignore discarded mounts (including the Strict Mode rehearsal).
    queueMicrotask(() => {
      if (!listeners.signal.aborted) sendEvent('deep_link_visit', initial)
    })
    openAt(initial, 'direct')
  } else if (initialUrl.searchParams.has('meme')) {
    setCurrentEntry(null, 'invalid')
  }
  listen(window, 'online', () => {
    for (const card of nearby) if (card.isConnected && card.dataset.imageError) loadThumb(card)
    if (state.active && !retry.hidden) retry.click()
  })

  return () => {
    clearTimeout(searchTimer)
    listeners.abort()
    resizeObserver.disconnect()
    thumbObserver.disconnect()
    viewObserver.disconnect()
    state.randomSequence++
    resetPendingView()
    for (const value of visibility.values()) clearTimeout(value.timer)
    cancelAnimationFrame(resizeFrame)
    history.scrollRestoration = oldRestoration
  }
}
