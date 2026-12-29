import { website, mountWebsite } from '../web/documents.js'
// File previews come from the same project and use-case libraries as the hero.
// The animated architecture overview combines three original diagrams from
// “Polish Diagrams”. Its first still remains motionless until the reader opens the full file.
const HOME = '/assets/home/'
const HERO = HOME + 'headlands/'
const FILES = HOME + 'project-files/'
const local = (name) =>
  new URL(name, new URL('/assets/home/project-examples/gallery/', import.meta.url)).href
const OFFICE = '/assets/se-use-cases/assets/icons/'
const OVERVIEW = local('./architecture.gif')
const STYLE = new URL('./gallery.css', import.meta.url)
STYLE.search = new URL(import.meta.url).search

const opening = HERO + 'crm-page-7.webp'
const examples = [
  {
    phase: 'Discovery',
    title: 'Business requirements',
    ext: 'pdf',
    preview: opening,
    second: HERO + 'crm-page-11.webp',
    pages: [7, 11],
    fullPreview: HERO + 'crm-page-7.webp',
    original: HOME + 'preview-documents/crm-requirements.pdf',
    alt: 'The CRM requirements compare the current process and the target workflow.',
    framing: 'requirements',
    label: 'Business requirements',
    hold: 1830,
  },
  {
    phase: 'Bid review',
    title: 'RFP matrix',
    ext: 'xlsx',
    preview: local('./rfp-matrix.png'),
    original: FILES + 'astervale-requirements-matrix.xlsx',
    alt: 'AsterVale’s matrix lists RFP clauses and the corresponding customer requirements.',
    framing: 'matrix',
    label: 'RFP matrix',
    hold: 1680,
  },
  {
    phase: 'Solution design',
    title: 'System architecture',
    ext: 'gif',
    preview: local('./architecture.jpg'),
    original: OVERVIEW,
    alt: 'Architecture views of Noumi’s product, deployment network and backup systems.',
    framing: 'architecture',
    label: 'System architecture',
    hold: 1740,
  },
  {
    phase: 'Prototyping',
    title: 'ProjectHub',
    ext: 'html',
    preview: HERO + 'dashboard.webp',
    original: FILES + 'projecthub-prototype.zip',
    alt: 'ProjectHub’s interactive project dashboard with milestones and delivery dates.',
    framing: 'prototype',
    label: 'Working prototype',
    hold: 1590,
  },
  {
    phase: 'Client proposal',
    title: 'Solution proposal',
    ext: 'docx',
    preview: HOME + 'preview-documents/solution-1.webp',
    second: HOME + 'preview-documents/solution-2.webp',
    third: HOME + 'preview-documents/solution-3.webp',
    pages: [1, 2, 3],
    original: HOME + 'preview-documents/astervale-solution-proposal.docx',
    alt: 'AsterVale proposal with a data flow diagram, a worked bid response, pilot checks and a fee schedule.',
    framing: 'proposal',
    label: 'Solution proposal',
    hold: 1820,
  },
  {
    phase: 'Business case',
    title: 'ROI brief',
    ext: 'html',
    preview: HOME + 'preview-documents/astervale-roi.webp',
    original: HOME + 'preview-documents/astervale-roi.zip',
    alt: 'AsterVale’s summary of projected benefits, pilot assumptions and costs.',
    framing: 'roi',
    label: 'ROI brief',
    hold: 1680,
  },
  {
    phase: 'Client review',
    title: 'Evaluation deck',
    ext: 'pptx',
    preview: HERO + 'slide3.webp',
    original: HOME + 'preview-documents/astervale-evaluation.pptx',
    alt: 'The evaluation deck breaks down the time spent preparing proposals and other materials.',
    framing: 'slides',
    label: 'Evaluation deck',
    hold: 1720,
  },
  {
    phase: 'Kickoff',
    title: 'Project milestones',
    ext: 'png',
    preview: local('./milestones.png'),
    original: local('./milestones.png'),
    alt: 'The project timeline runs from initiation to acceptance and handover.',
    framing: 'milestones',
    label: 'Milestones',
    hold: 1510,
  },
  {
    phase: 'Scheduling',
    title: 'Gantt chart',
    ext: 'drawio',
    preview: HERO + 'plan.webp',
    original: FILES + 'gantt-chart.drawio',
    alt: 'The editable Gantt chart shows dependencies and the six project milestones.',
    framing: 'schedule',
    label: 'Gantt chart',
    hold: 1620,
  },
  {
    phase: 'Handoff',
    title: 'Pilot action plan',
    ext: 'xlsx',
    preview: HOME + 'create-deliverables/handoff.webp',
    original: HOME + 'create-deliverables/pilot-handoff.xlsx',
    alt: 'The pilot handoff lists each action, owner, due date and meeting reference.',
    framing: 'handoff',
    label: 'Pilot handoff',
    hold: 1870,
  },
]

const file = (d) => d.title + '.' + d.ext
const paths = {
  grid: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z',
  expand: 'M4 9V4h5m6 0h5v5M4 15v5h5m6 0h5v-5',
  close: 'm6 6 12 12M18 6 6 18',
  download: 'M12 3v12m-5-5 5 5 5-5M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3',
  prev: 'm14 6-6 6 6 6',
  next: 'm10 6 6 6-6 6',
  picture:
    'M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2ZM3 17l5-5 3 3 4-5 6 6M10 8a1.5 1.5 0 1 0-3 0 1.5 1.5 0 0 0 3 0',
  diagram: 'M9 3h6v5H9ZM3 16h6v5H3Zm12 0h6v5h-6ZM12 8v4m-6 4v-4h12v4',
}
const icon = (name) =>
  '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="' + paths[name] + '"/></svg>'
function fileIcon(ext) {
  const name = { pdf: 'pdf', xlsx: 'excel', docx: 'word', html: 'html', pptx: 'ppt' }[ext]
  return name
    ? '<img alt="" src="' + OFFICE + name + '.svg">'
    : icon(ext === 'drawio' ? 'diagram' : 'picture')
}

// The index, spread and reader all refer to the same page renders.
const thumbnail = (d, i) => local('tile-' + d.framing + (i === 1 ? '-2' : '') + '.webp')
const renders = (d) => [d.preview, d.second, d.third].filter(Boolean)
function pageImages(d) {
  return renders(d)
    .slice(0, 2)
    .map(
      (url, i) => `<img alt="" draggable="false" decoding="async"
    data-sheet="${i}" data-detail="${url}" src="${['requirements', 'proposal', 'roi'].includes(d.framing) ? url : thumbnail(d, i)}">`,
    )
    .join('')
}

const instances = new WeakMap()
export function mount(host, { previewFile } = {}) {
  instances.get(host)?.()
  const root = host.shadowRoot || host.attachShadow({ mode: 'open' })
  const controller = new AbortController()
  const listen = (el, type, handler, options = {}) =>
    el.addEventListener(type, handler, { ...options, signal: controller.signal })
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const bundled = typeof __GALLERY_CSS__ === 'string'
  const css = document.createElement(bundled ? 'style' : 'link')
  if (bundled) css.textContent = __GALLERY_CSS__
  else {
    css.rel = 'stylesheet'
    css.href = STYLE.href
  }
  const shell = document.createElement('div')
  shell.hidden = true
  // The only template data is the author-maintained collection above.
  shell.innerHTML =
    '<section class="gallery" aria-label="The files you need at every stage of a project" aria-roledescription="carousel">' +
    '<div class="window">' +
    '<div class="top">' +
    '<span class="identity"><span class="phase"></span>' +
    '<span class="chevron">' +
    icon('next') +
    '</span>' +
    '<span class="format"></span><span class="name"></span></span>' +
    '<a class="visit" hidden target="_blank" rel="noopener noreferrer"></a>' +
    '<button type="button" class="index"><span class="count"></span>' +
    '<span class="grid-icon">' +
    icon('grid') +
    '</span>' +
    '<span class="return">' +
    icon('next') +
    '</span></button>' +
    '<div class="turn"><button type="button" class="older" aria-label="Previous deliverable">' +
    icon('prev') +
    '</button>' +
    '<span class="position-inline"></span><button type="button" class="newer" aria-label="Next deliverable">' +
    icon('next') +
    '</button></div>' +
    '<button type="button" class="expand" aria-label="Open full preview" aria-haspopup="dialog">' +
    icon('expand') +
    '</button></div>' +
    '<div class="desk" role="group" aria-label="Choose a deliverable">' +
    examples
      .map(
        (d, i) =>
          '<button type="button" class="thumb" data-index="' +
          i +
          '" disabled>' +
          '<span class="print"><span class="art ' +
          d.framing +
          (d.second ? ' spread' : '') +
          '">' +
          pageImages(d) +
          '</span></span>' +
          '<span class="caption"><span class="format">' +
          fileIcon(d.ext) +
          '</span>' +
          '<span>' +
          d.label +
          '</span></span>' +
          '</button>',
      )
      .join('') +
    '<div class="web-slot" hidden></div></div></div></section>' +
    '<dialog aria-labelledby="viewer-title"><div class="reader">' +
    '<header><h2 id="viewer-title"></h2><a class="launch" hidden target="_blank" rel="noopener noreferrer"></a><a class="download" download>' +
    icon('download') +
    '<span></span></a><button type="button" class="close" aria-label="Close preview" autofocus>' +
    icon('close') +
    '</button></header>' +
    '<div class="body"><button type="button" class="page"><img alt="" draggable="false"></button><div class="web-reader" hidden></div></div>' +
    '<footer><div class="sheets" role="group" aria-label="Selected pages">' +
    '<button type="button" class="sheet"></button>'.repeat(Math.max(...examples.map(d => d.pages?.length || 0))) +
    '</div>' +
    '<div class="navigate"><button type="button" class="prev" aria-label="Previous file">' +
    icon('prev') +
    '</button><span class="position" aria-live="polite"></span><button type="button" class="next" aria-label="Next file">' +
    icon('next') +
    '</button></div></footer>' +
    '</div></dialog>'

  const q = (s) => shell.querySelector(s)
  const thumbs = [...shell.querySelectorAll('.thumb')]
  const art = [...shell.querySelectorAll('.art')]
  const stage = q('.gallery')
  const desk = q('.desk')
  const identity = q('.identity')
  const index = q('.index')
  const expand = q('.expand')
  const modal = q('dialog')
  const page = q('.page')
  const full = q('.page img')
  const scroll = q('.body')
  const save = q('.download')
  const visit = q('.visit'),
    launch = q('.launch')
  const stageSlot = q('.web-slot'),
    readerSlot = q('.web-reader')
  let embedded,
    readerView,
    route = ''
  const bindLink = (link, site) => {
    link.hidden = !site
    if (!site) {
      link.removeAttribute('href')
      return
    }
    link.href = site.href
    link.innerHTML =
      site.action +
      ' <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 12.5l9-9m-7 0h7v7"/></svg>'
  }
  const total = examples.length
  const decoded = new Set()
  const failed = new Set()
  const motions = new Set()
  let current = -1
  let ready = false
  let cssReady = false
  let enabled = true
  let visible = false
  let keyboard = false
  let hovering = false
  let overview = true
  let intro = true
  let entered = false
  let sheet = 0
  const pageKeys = Array.from(shell.querySelectorAll('.sheet'))
  const photos = art.map((node) => [...node.querySelectorAll('img')])
  let finished = false
  let touchStart = null
  let blockClickUntil = 0
  let timer,
    anchor,
    remaining = 0,
    delayed = false
  const easing = 'cubic-bezier(.19,.77,.22,1)'
  const canMove = () => !reduced.matches && !!stage.animate
  const inView = () => enabled && visible && !document.hidden && !controller.signal.aborted
  const canAdvance = () =>
    ready &&
    inView() &&
    !finished &&
    !keyboard &&
    !hovering &&
    !touchStart &&
    !modal.open &&
    !reduced.matches

  function move(element, frames, duration, delay = 0, curve = easing) {
    if (!canMove()) return
    const animation = element.animate(frames, { duration, delay, easing: curve, fill: 'backwards' })
    motions.add(animation)
    const remove = () => motions.delete(animation)
    animation.finished.then(remove, remove)
    return animation
  }
  function settle() {
    for (const motion of motions) motion.cancel()
    motions.clear()
    for (const t of thumbs) t.classList.remove('leaving', 'anchor')
  }
  function pause() {
    if (timer == null) return
    remaining = Math.max(0, remaining - (performance.now() - anchor))
    clearTimeout(timer)
    timer = null
  }
  function sync() {
    // Only halt a transition if the stage itself disappears. Interacting with
    // the document pauses the dwell time, never maroons two half-visible pages.
    if (!inView()) {
      hovering = false
      touchStart = null
    }
    for (const motion of motions) {
      if (!inView() && motion.playState === 'running') motion.pause()
      else if (inView() && motion.playState === 'paused') motion.play()
    }
    if (!canAdvance()) return pause()
    if (timer != null) return
    anchor = performance.now()
    timer = setTimeout(advance, remaining)
  }
  function neighbor(by, from = current, available = decoded) {
    let i = from
    for (let count = 0; count < total; count++) {
      i = (i + by + total) % total
      if (available.has(i)) return i
    }
    return from
  }
  function advance() {
    timer = null
    if (!canAdvance()) return
    if (overview) {
      if (intro) {
        intro = false
        layout(false, true)
        sync()
        return
      }
      finished = true
      host.dispatchEvent(new Event('deliverables-complete'))
      return
    }
    // Keep the current page intact while a slower file finishes decoding.
    // A single missing response cannot hold the whole presentation hostage.
    const next = examples.findIndex((_, i) => i > current && !failed.has(i))
    if (next >= 0 && !decoded.has(next) && !delayed) {
      delayed = true
      remaining = 850
    } else {
      const n = neighbor(1)
      if (n > current) show(n)
      else layout(true, true)
    }
    sync()
  }

  function describe() {
    const d = examples[current]
    const suffix = document.createElement('span')
    suffix.textContent = '.' + d.ext
    q('.phase').textContent = overview ? 'The files you need at every stage of a project' : d.phase
    q('.identity .format').innerHTML = fileIcon(d.ext)
    q('.name').replaceChildren(d.title, suffix)
    q('.count').textContent = total - failed.size + ' examples'
    q('.position-inline').textContent = current + 1 + ' / ' + total
    q('.position-inline').setAttribute('aria-label', 'File ' + (current + 1) + ' of ' + total)
    index.setAttribute(
      'aria-label',
      overview ? 'View all ' + (total - failed.size) + ' examples in order' : 'Show all files',
    )
    index.setAttribute('aria-expanded', String(overview))
    expand.setAttribute('aria-label', 'Open full preview of ' + file(d))
    for (const [n, thumb] of thumbs.entries()) {
      const chosen = n === current
      thumb.classList.toggle('open', chosen)
      thumb.removeAttribute('aria-hidden')
      thumb.tabIndex = overview || chosen ? 0 : -1
      thumb.setAttribute(
        'aria-label',
        (overview ? 'Show ' : 'Open ') + examples[n].phase + ', ' + file(examples[n]),
      )
      if (overview) thumb.removeAttribute('aria-haspopup')
      else thumb.setAttribute('aria-haspopup', 'dialog')
    }
    showWebFile()
  }

  function showWebFile() {
    embedded?.destroy()
    embedded = null
    stageSlot.hidden = true
    stageSlot.replaceChildren()
    desk.classList.remove('embedded')
    const d = examples[current]
    const site = !overview && d.ext === 'html' && website(d.framing, 0, route)
    bindLink(visit, site)
    if (!site || modal.open || !enabled) return
    stageSlot.hidden = false
    // Start with the same thumbnail that the visitor chose. Hand off to the
    // live document as soon as its own content is ready.
    embedded = mountWebsite(stageSlot, site, {
      ready(ok) {
        if (!ok) {
          stageSlot.hidden = true
          return
        }
        desk.classList.add('embedded')
        thumbs[current].tabIndex = -1
        thumbs[current].setAttribute('aria-hidden', 'true')
      },
      interact() {
        finished = true
        sync()
      },
      hover() {
        hovering = true
        sync()
      },
      navigate(hash) {
        route = hash
        bindLink(visit, website(d.framing, 0, hash))
      },
      escape() {
        layout(true)
        index.focus({ preventScroll: true })
      },
    })
  }

  // Keep thumbnails visible until the sharp original is fully decoded.
  // Only the current spread and its next neighbor need a higher resolution.
  function sharpen(i) {
    photos[i].forEach((image) => {
      if (image.dataset.requested || image.hidden) return
      const detail = new Image()
      detail.fetchPriority = i === current ? 'auto' : 'low'
      image.dataset.requested = '1'
      detail.src = image.dataset.detail
      const apply = () => {
        if (!controller.signal.aborted && detail.naturalWidth) image.src = detail.src
      }
      if (detail.decode)
        detail.decode().then(apply, () => {
          delete image.dataset.requested
        })
      else detail.onload = apply
    })
  }
  function prepare() {
    sharpen(current)
    if (current + 1 < total) sharpen(current + 1)
  }
  function revealDetails(i) {
    if (photos[i][1])
      move(
        photos[i][1],
        [
          { transform: 'translate(4%,3%)', opacity: 0.1 },
          { transform: 'none', opacity: 1 },
        ],
        375,
        140,
      )
  }

  function show(i, hold = 0) {
    if (!decoded.has(i)) return
    pause()
    delayed = false
    remaining = Math.max(examples[i].hold + 105, hold)
    finished = false
    if (i === current && !overview) return
    const previous = current
    current = i
    route = ''
    sheet = 0
    intro = false
    prepare()
    if (overview) {
      layout(false)
      return
    }
    settle()
    describe()
    if (previous < 0 || !canMove() || !inView() || modal.open) return

    revealDetails(i)
    // Turn a sheet, then let its filename settle. The page and its heading
    // always change in the same frame, including reversing with the keyboard.
    const sign = i === neighbor(-1, previous) ? -1 : 1
    const old = thumbs[previous]
    old.classList.add('leaving')
    const exit = move(
      old,
      [
        { transform: 'none', opacity: 1 },
        { transform: 'scale(.974)', opacity: 0.78, offset: 0.37 },
        {
          transform:
            'translate(' + -sign * 9 + '%,-3.5%) rotate(' + -sign * 1.8 + 'deg) scale(.95)',
          opacity: 0,
        },
      ],
      290,
      0,
      'cubic-bezier(.4,0,.6,1)',
    )
    exit.onfinish = () => old.classList.remove('leaving')
    move(
      thumbs[i],
      [
        {
          transform: 'translate(' + sign * 12 + '%,12%) rotate(' + sign * 2.2 + 'deg) scale(.945)',
          opacity: 0,
        },
        { opacity: 1, offset: 0.65 },
        { transform: 'none', opacity: 1 },
      ],
      475,
      62,
      'cubic-bezier(.18,.74,.21,1)',
    )
    move(
      identity,
      [
        { transform: 'translateY(5px)', opacity: 0 },
        { transform: 'none', opacity: 1 },
      ],
      300,
      50,
    )
  }

  // Carry the exact paper from the index into the reader. Measure each
  // page separately so neither a wide diagram nor a spread gets stretched.
  function layout(all, auto = false) {
    pause()
    settle()
    const selected = thumbs[current]
    const paper = photos[current].filter((el) => !el.hidden)
    const animate = canMove() && inView() && !modal.open
    const start = animate && paper.map((el) => el.getBoundingClientRect())
    overview = all
    if (all) route = ''
    hovering = false
    finished = !auto
    intro = false
    if (!all) prepare()
    remaining = all ? 2450 : examples[current].hold + 340
    stage.classList.toggle('overview', all)
    describe()
    if (!animate) return
    selected.classList.add('anchor')
    paper.forEach((image, i) => {
      const first = start[i]
      const last = image.getBoundingClientRect()
      if (!first.width || !last.width || !first.height || !last.height) return
      const dx = first.left - last.left + (first.width - last.width) / 2
      const dy = first.top - last.top + (first.height - last.height) / 2
      const transition = move(
        image,
        [
          { transform: `translate(${dx}px,${dy}px) scale(${first.width / last.width})` },
          { transform: 'none' },
        ],
        all ? 635 : 525,
        i * 44,
        'cubic-bezier(.33,.01,.16,1)',
      )
      transition.onfinish = () => selected.classList.remove('anchor')
    })
    move(identity, [{ opacity: 0 }, { opacity: 1 }], 230, 100)
    if (!all) return

    const origin = selected.getBoundingClientRect()
    const tiles = thumbs
      .filter((t) => t !== selected && !t.disabled)
      .map((tile) => {
        const box = tile.getBoundingClientRect()
        const x = origin.left + origin.width / 2 - box.left - box.width / 2
        const y = origin.top + origin.height / 2 - box.top - box.height / 2
        return { tile, x, y, distance: Math.hypot(x, y) }
      })
      .sort((a, b) => a.distance - b.distance)
    move(
      selected.querySelector('.caption'),
      [
        { opacity: 0, transform: 'translateY(-4px)' },
        { opacity: 1, transform: 'none' },
      ],
      270,
      415,
    )
    tiles.forEach(({ tile, x, y }, rank) => {
      move(
        tile,
        [
          { opacity: 0, transform: 'translate(' + x * 0.34 + 'px,' + y * 0.34 + 'px) scale(.62)' },
          { opacity: 1, transform: 'scale(1.016)', offset: 0.76 },
          { opacity: 1, transform: 'none' },
        ],
        520,
        260 + rank * 53,
        'cubic-bezier(.17,.7,.22,1)',
      )
    })
  }

  function select(i, focus = false) {
    if (!decoded.has(i)) return
    if (previewFile) {
      current = i
      sheet = 0
      route = ''
    } else show(i)
    finished = true
    if (modal.open) {
      // Switching documents can remove the focused page or website control.
      const active = root.activeElement
      updateReader()
      if (active && (!active.isConnected || active.closest('[hidden]') || active.matches(':disabled'))) {
        q('.close').focus({ preventScroll: true })
      }
    } else if (focus) thumbs[i].focus({ preventScroll: true })
    sync()
  }
  function setZoom(on) {
    scroll.classList.toggle('zoomed', on)
    page.setAttribute('aria-label', on ? 'Fit preview' : 'Zoom in')
    page.setAttribute('aria-pressed', String(on))
    scroll.scrollTop = 0
    scroll.scrollLeft = 0
  }
  function updateReader() {
    const d = examples[current]
    q('#viewer-title').textContent = file(d)
    q('.position').textContent = current + 1 + ' / ' + total
    if (!previewFile) {
      save.href = d.original
      const caption = d.original.endsWith('.zip') ? 'Download ZIP' : 'Download'
      save.setAttribute('aria-label', caption + ' for ' + d.title)
      q('.download span').textContent = caption
    }
    readerView?.destroy()
    readerView = null
    readerSlot.replaceChildren()
    const site = d.ext === 'html' && website(d.framing, 0, route)
    bindLink(
      launch,
      site ||
        (d.ext === 'pdf' && { action: 'Open PDF', href: d.original + '#page=' + d.pages[sheet] }),
    )
    page.hidden = !!site
    readerSlot.hidden = !site
    if (site) {
      setZoom(false)
      q('.sheets').hidden = true
      readerView = mountWebsite(readerSlot, site, {
        navigate(hash) {
          route = hash
          bindLink(launch, website(d.framing, 0, hash))
        },
        escape() {
          modal.close()
        },
      })
      return
    }
    // Display the already decoded still while the larger document arrives.
    q('.sheets').hidden = !d.pages
    if (d.pages)
      pageKeys.forEach((btn, i) => {
        btn.hidden = i >= d.pages.length
        if (btn.hidden) return
        btn.textContent = 'Page ' + d.pages[i]
        btn.setAttribute('aria-pressed', String(i === sheet))
        btn.disabled = !!photos[current][i]?.hidden
      })
    const pageAtOpen = sheet
    const source =
      d.ext === 'gif' && !reduced.matches
        ? d.original
        : sheet ? renders(d)[sheet] : d.fullPreview || d.preview
    full.src = photos[current][sheet]?.src || source
    if (source && !full.src.endsWith(source)) {
      const highRes = new Image()
      highRes.onload = () => {
        if (
          modal.open &&
          sheet === pageAtOpen &&
          d === examples[current] &&
          !(d.ext === 'gif' && source === d.original && reduced.matches)
        )
          full.src = source
      }
      highRes.src = source
    }
    full.alt = d.alt + (d.pages ? ' Page ' + d.pages[sheet] + '.' : '')
    setZoom(false)
  }
  function present(which = 0) {
    if (modal.open || current < 0) return
    pause()
    finished = true
    sheet = which
    host.setAttribute('data-modal', '')
    modal.showModal()
    updateReader()
    q('.close').focus({ preventScroll: true })
  }
  function dismiss() {
    readerView?.destroy()
    readerView = null
    readerSlot.replaceChildren()
    host.removeAttribute('data-modal')
    if (!host.isConnected || controller.signal.aborted) return
    pause()
    if (previewFile) {
      destroy()
      return
    }
    if (!overview) showWebFile()
    remaining = 5200
    keyboard = !!root.activeElement?.matches(':focus-visible')
    sync()
  }
  function onKeys(e) {
    if (e.altKey || e.metaKey || e.ctrlKey) return
    if (!modal.open && !overview && e.key === 'Escape') {
      e.preventDefault()
      layout(true)
      index.focus({ preventScroll: true })
      sync()
      return
    }
    const focused = e.target.closest('.thumb')
    const from = focused && overview ? Number(focused.dataset.index) : current
    let target
    if (e.key === 'ArrowLeft') target = neighbor(-1, from)
    if (e.key === 'ArrowRight') target = neighbor(1, from)
    if (e.key === 'Home') target = neighbor(1, total - 1)
    if (e.key === 'End') target = neighbor(-1, 0)
    if (target === undefined) return
    e.preventDefault()
    e.stopPropagation()
    if (!modal.open) keyboard = true
    if (overview) {
      thumbs[target].focus({ preventScroll: true })
      return
    }
    select(target, !modal.open && !!focused)
  }

  listen(index, 'click', () => {
    if (overview) {
      current = neighbor(1, total - 1)
      sheet = 0
      layout(false, true)
    } else layout(true)
    sync()
  })
  listen(expand, 'click', () => present())
  listen(q('.older'), 'click', () => select(neighbor(-1)))
  listen(q('.newer'), 'click', () => select(neighbor(1)))
  pageKeys.forEach((btn, k) =>
    listen(btn, 'click', () => {
      if (sheet === k) return
      sheet = k
      updateReader()
    }),
  )
  listen(desk, 'click', (event) => {
    const item = event.target.closest('.thumb')
    if (!item || (event.detail && performance.now() < blockClickUntil)) return
    if (overview) select(Number(item.dataset.index), keyboard)
    else present(Number(event.target.dataset.sheet || 0))
  })
  listen(shell, 'keydown', onKeys)
  listen(page, 'click', () => setZoom(!scroll.classList.contains('zoomed')))
  listen(q('.close'), 'click', () => modal.close())
  listen(modal, 'click', (e) => {
    if (e.target === modal) modal.close()
  })
  listen(modal, 'close', dismiss)
  listen(q('.prev'), 'click', () => select(neighbor(-1)))
  listen(q('.next'), 'click', () => select(neighbor(1)))
  listen(stage, 'focusin', (e) => {
    keyboard = e.target.matches(':focus-visible')
    sync()
  })
  listen(stage, 'focusout', () => {
    if (keyboard && overview) remaining = Math.max(remaining, 1500)
    keyboard = false
    sync()
  })
  // A stationary cursor can enter the stage as the page scrolls or a tile
  // animates underneath it. Only actual pointer movement pauses the presentation.
  listen(stage, 'pointermove', (e) => {
    if (finished || hovering || touchStart || !inView()) return
    if (e.pointerType !== 'mouse' || !(e.movementX || e.movementY)) return
    hovering = true
    sync()
  })
  listen(stage, 'pointerleave', () => {
    if (!hovering) return
    hovering = false
    remaining = Math.max(remaining, 1500)
    sync()
  })
  listen(stage, 'pointerdown', (e) => {
    if (!e.isPrimary) return
    keyboard = false
    touchStart = {
      x: e.clientX,
      y: e.clientY,
      id: e.pointerId,
      swipe: !overview && !!e.target.closest('.thumb'),
    }
    sync()
  })
  listen(window, 'pointerup', (e) => {
    if (touchStart?.id !== e.pointerId) return
    const dx = e.clientX - touchStart.x
    const dy = e.clientY - touchStart.y
    const swipe = touchStart.swipe && Math.abs(dx) > 34 && Math.abs(dx) > Math.abs(dy)
    touchStart = null
    if (swipe) {
      blockClickUntil = performance.now() + 350
      select(neighbor(dx < 0 ? 1 : -1))
    }
    sync()
  })
  listen(window, 'pointercancel', () => {
    touchStart = null
    sync()
  })
  listen(document, 'visibilitychange', sync)
  listen(reduced, 'change', () => {
    if (reduced.matches) settle()
    if (modal.open) updateReader()
    sync()
  })
  listen(host, 'deliverables-pause', () => {
    enabled = false
    embedded?.destroy()
    embedded = null
    keyboard = false
    touchStart = null
    if (modal.open) modal.close()
    sync()
  })
  function openIndex() {
    pause()
    settle()
    current = neighbor(1, total - 1)
    sheet = 0
    finished = false
    keyboard = false
    hovering = false
    intro = true
    overview = true
    route = ''
    entered = false
    remaining = 3350
    stage.classList.add('overview')
    describe()
    introduce()
  }
  function introduce() {
    if (!ready || !inView() || !intro || entered) return
    entered = true
    thumbs.forEach((tile, i) =>
      move(
        tile,
        [
          { opacity: 0.14, transform: 'translateY(12px) scale(.965)' },
          { opacity: 1, transform: 'none' },
        ],
        455,
        i * 43,
      ),
    )
    prepare()
  }
  listen(host, 'deliverables-play', () => {
    enabled = true
    if (ready) openIndex()
    sync()
  })
  const observer = new IntersectionObserver(
    (entries) => {
      const entry = entries[entries.length - 1]
      visible = entry.isIntersecting && entry.intersectionRatio >= 0.45
      introduce()
      sync()
    },
    { threshold: [0, 0.45, 1] },
  )
  function error() {
    if (!controller.signal.aborted) host.dispatchEvent(new Event('deliverables-error'))
  }
  let startTimer
  function start(force = false) {
    if (ready || !cssReady || controller.signal.aborted || !decoded.size) return
    // Usually everything fits into one quick initial burst. A slow or
    // broken preview cannot keep the other documents off the screen.
    if (!force && decoded.size + failed.size < total) {
      startTimer ??= setTimeout(() => start(true), 550)
      return
    }
    clearTimeout(startTimer)
    ready = true
    openIndex()
    shell.hidden = false
    host.setAttribute('data-ready', '')
    observer.observe(stage)
    host.dispatchEvent(new Event('deliverables-ready'))
  }
  function decode(img) {
    if (img.decode)
      return img.decode().catch((err) => {
        if (!img.naturalWidth) throw err
      })
    return new Promise((resolve, reject) => {
      if (img.complete) return img.naturalWidth ? resolve() : reject()
      listen(img, 'load', resolve, { once: true })
      listen(img, 'error', reject, { once: true })
    })
  }
  // Standalone reader for the homepage rail, with the same pages and navigation.
  if (previewFile) {
    overview = false
    stage.hidden = true
    save.remove()
    modal.classList.add('rail-reader')
    current = examples.findIndex(d => d.framing === previewFile)
    examples.forEach((_, i) => decoded.add(i))
    listen(css, 'load', () => {
      shell.hidden = false
      present()
    })
    listen(css, 'error', error)
    root.replaceChildren(css, shell)
    instances.set(host, destroy)
    if (bundled) css.dispatchEvent(new Event('load'))
    return destroy
  }
  photos.forEach((pair, i) => {
    Promise.all(
      pair.map(async (img, n) => {
        try {
          await decode(img)
        } catch {
          if (controller.signal.aborted) return false
          // A missing thumbnail may still have a valid project original.
          img.src = img.dataset.detail
          try {
            await decode(img)
          } catch {
            img.hidden = true
            if (n === 1) art[i].classList.remove('spread')
            return false
          }
        }
        img.style.setProperty('--ratio', String(img.naturalWidth / img.naturalHeight))
        return true
      }),
    ).then(([ok]) => {
      if (controller.signal.aborted) return
      if (!ok) {
        failed.add(i)
        if (failed.size === total) return error()
      } else {
        decoded.add(i)
        thumbs[i].disabled = false
        if (ready && intro && i < current) {
          current = i
          describe()
        }
      }
      if (!ready) start()
      else if (overview) q('.count').textContent = total - failed.size + ' examples'
    })
  })
  listen(css, 'error', error)
  listen(css, 'load', () => {
    cssReady = true
    start()
  })
  root.replaceChildren(css, shell)
  if (bundled) css.dispatchEvent(new Event('load'))
  function destroy() {
    clearTimeout(startTimer)
    controller.abort()
    embedded?.destroy()
    readerView?.destroy()
    pause()
    observer.disconnect()
    settle()
    if (modal.open) modal.close()
    host.removeAttribute('data-ready')
    host.removeAttribute('data-modal')
    root.replaceChildren()
    instances.delete(host)
  }
  instances.set(host, destroy)
  return destroy
}
