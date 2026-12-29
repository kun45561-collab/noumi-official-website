// The interactive preview, public destination and downloadable archive are separate resources.
// Keep the hero and the deliverables gallery on the same set of documents.
const sites = {
  prototype: {
    title: 'ProjectHub',
    action: 'Open demo',
    src: '/assets/home/project-examples/web/projecthub.html',
    href: 'https://app.noumi.ai/light-systems/ls-3c5e953500d4fa932e0e1bd2bac28f01/',
    routes: ['#/project-dashboard', '#/project-detail/p3', '#/progress-sharing/l1'],
    width: 1440,
    height: 1010,
  },
  competitive: {
    title: 'AsterVale | Win/Loss & Competitive Analysis',
    action: 'Open report',
    src: '/assets/se-use-cases/files/AsterVale_CRM_Win_Loss_and_Competitive_Analysis.html',
    width: 1220,
    height: 884,
    scroll: true,
  },
  bosch: {
    title: 'Robert Bosch GmbH | Company Background Brief',
    action: 'Open report',
    src: '/compare-pages/assets/v3-proof/Bosch-account-brief.html',
    width: 1376,
    height: 994,
    scroll: true,
  },
  roi: {
    title: 'AsterVale ROI & Pilot Decision',
    action: 'Open brief',
    src: '/assets/home/preview-documents/astervale-roi.html',
    width: 1024,
    height: 1400,
  },
}
export function website(id, page = 0, route = '') {
  const site = sites[id]
  if (!site) return
  const hash = site.routes
    ? /^#\/[a-z-]+(?:\/[A-Za-z0-9_-]+)?$/.test(route)
      ? route
      : site.routes[page] || site.routes[0]
    : ''
  return { ...site, route: hash, href: (site.href || site.src) + hash, src: site.src + hash }
}

// Interactive previews keep their own scrolling. A responsive static document
// reflows inside the reader, which owns both scrolling and magnification.
export function mountWebsite(slot, site, options = {}) {
  const frame = document.createElement('iframe')
  const stage = document.createElement('div')
  const lifetime = new AbortController()
  const { signal } = lifetime
  let height = site.height,
    zoom = 1,
    finished = false
  const layout = () => {
    if (!slot.clientWidth || !slot.clientHeight || signal.aborted) return
    const width = options.responsive ? slot.clientWidth : site.width
    if (options.responsive) frame.style.width = width + 'px'
    if (options.responsive && !site.routes && !site.scroll && finished) {
      const body = frame.contentDocument?.body
      if (body) {
        height = Math.ceil(body.getBoundingClientRect().height)
        frame.style.height = height + 'px'
      }
    }
    const widthFit = slot.clientWidth / width
    const fit = options.fillHeight || options.fitWidth ? widthFit : Math.min(widthFit, slot.clientHeight / height)
    if (options.fillHeight) {
      height = Math.ceil(slot.clientHeight / widthFit)
      frame.style.height = height + 'px'
    }
    const scale = Math.floor(fit * zoom * 10000) / 10000
    stage.style.width = Math.ceil(width * scale) + 'px'
    stage.style.height =
      Math.ceil(options.fillHeight ? slot.clientHeight * zoom : height * scale) + 'px'
    frame.style.transform = 'scale(' + scale + ')'
  }
  const size = new ResizeObserver(layout)
  function finish(success) {
    if (signal.aborted || finished) return
    finished = true
    clearTimeout(timeout)
    slot.removeAttribute('aria-busy')
    if (success) {
      layout()
      stage.style.opacity = '1'
    } else {
      size.disconnect()
      const link = document.createElement('a')
      link.href = site.href
      link.target = '_blank'
      link.rel = 'noopener noreferrer'
      link.className = 'web-fallback'
      link.textContent = 'Preview unavailable. ' + site.action + ' ↗'
      slot.replaceChildren(link)
    }
    options.ready?.(success)
  }
  const timeout = setTimeout(() => finish(false), 8000)
  slot.setAttribute('aria-busy', 'true')
  Object.assign(slot.style, {
    display: 'flex',
    width: '100%',
    height: '100%',
    position: 'relative',
    overflow: 'visible',
  })
  Object.assign(stage.style, {
    margin: 'auto',
    position: 'relative',
    flex: 'none',
    overflow: 'hidden',
    opacity: '0',
    background: '#fff',
  })
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches)
    stage.style.transition = 'opacity 175ms ease-out'
  Object.assign(frame.style, {
    display: 'block',
    border: '0',
    maxWidth: 'none',
    maxHeight: 'none',
    position: 'absolute',
    top: 0,
    left: 0,
    transformOrigin: '0 0',
    width: site.width + 'px',
    height: height + 'px',
  })
  frame.title = site.title
  frame.referrerPolicy = 'no-referrer'
  // ProjectHub gets script execution on an opaque origin. The static brief has no
  // script privileges and can be measured to include the last line at every size.
  frame.setAttribute('sandbox', site.routes || site.scroll ? 'allow-scripts' : 'allow-same-origin')
  frame.addEventListener('error', () => finish(false), { signal })
  if (site.scroll) {
    frame.addEventListener('load', () => finish(true), { signal })
  } else if (site.routes) {
    window.addEventListener(
      'message',
      (event) => {
        if (
          event.source !== frame.contentWindow ||
          !frame.isConnected ||
          event.data?.source !== 'projecthub-preview'
        )
          return
        const { type, route } = event.data
        if (type === 'ready') finish(true)
        if (type === 'navigate') options.navigate?.(route)
        if (type === 'interact') options.interact?.()
        if (type === 'hover') options.hover?.()
        if (type === 'escape') options.escape?.()
      },
      { signal },
    )
  } else {
    frame.addEventListener(
      'load',
      () => {
        try {
          const doc = frame.contentDocument
          if (!doc?.querySelector('.sheet')) return finish(false)
          height = Math.ceil(doc.body.getBoundingClientRect().height)
          frame.style.height = height + 'px'
          doc.addEventListener('pointerdown', () => options.interact?.(), { signal })
          doc.addEventListener(
            'pointermove',
            (e) => {
              if (e.movementX || e.movementY) options.hover?.()
            },
            { signal },
          )
          doc.addEventListener(
            'keydown',
            (e) => {
              if (e.key === 'Escape') options.escape?.()
            },
            { signal },
          )
          finish(true)
        } catch {
          finish(false)
        }
      },
      { signal },
    )
  }
  frame.src = site.src
  slot.replaceChildren(stage)
  stage.append(frame)
  size.observe(slot)
  layout()
  return {
    zoom(value) {
      zoom = value
      layout()
    },
    destroy() {
      clearTimeout(timeout)
      size.disconnect()
      lifetime.abort()
      frame.remove()
    },
  }
}
