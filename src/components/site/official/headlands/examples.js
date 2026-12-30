import { setupWorkbench } from './workbench'
import { recoverCover } from '../../recover-library-cover'
import { conversation, documentActions, projectName } from './workbenchUI'
import { spreadsheet } from './worksheet'
import { mountPdf } from './pdfReader'
import { mountDeck } from './slideDeck'
import {
  website,
  mountWebsite,
} from '../../../../../public/assets/home/project-examples/web/documents.js'
import sourceCatalog from './sourceCatalog.json'
import stories from './stories.json'
import { renderFiles, sourceChips, visibleFiles, workspaceFiles } from './fileTree'
import {
  html,
  rich,
  attrs,
  icon,
  documentName,
  pageCaption,
  previewAttributes,
  previewSizes,
  pageNumber,
  highlight,
} from './workspaceUI'

// ProjectHub's public management views have a fixed sidebar. Use the same route
// in the responsive copy on small screens. The public client view already adapts.
function responsivePrototype(src) {
  return src.replace('#', '?view=responsive#')
}

export function demoDestination(href, compact) {
  if (!/^https:\/\/(?:app|www)\.noumi\.ai\/light-systems\//.test(href)) return href
  const { hash, pathname } = new URL(href)
  if (!hash) return href
  const site = website('prototype', 0, hash)
  if (site.route !== hash || new URL(site.href).pathname !== pathname) return href
  // The shared gallery uses the marketing URL. Skip both redirects in the workspace.
  if (!compact || hash.startsWith('#/progress-sharing/'))
    return href.replace('https://www.noumi.ai/', 'https://app.noumi.ai/')
  return responsivePrototype(site.src)
}

export function mountExamples(root) {
  const lifetime = new AbortController()
  const { signal } = lifetime
  const $ = (key) => root.querySelector('#' + CSS.escape(key))
  root.querySelectorAll('[data-icon]').forEach((el) => (el.innerHTML = icon(el.dataset.icon)))
  const app = $('workspace'),
    tabs = $('tabs'),
    ex = $('examples'),
    filter = $('filter'),
    files = $('files'),
    reader = $('reader'),
    detail = $('projectView'),
    stage = $('workspaceStage'),
    preview = $('preview'),
    big = $('big')
  // The first responsive page may have failed before the interactive demo mounted.
  app.querySelectorAll('.paper img[srcset]').forEach(recoverCover)
  app.addEventListener('error', ({ target }) => {
    if (target instanceof HTMLImageElement) recoverCover(target)
  }, { capture: true, signal })
  const reduced = matchMedia('(prefers-reduced-motion: reduce)'),
    narrow = matchMedia('(max-width: 1000px)')
  const currentHash = () => stories.findIndex((s) => s.key === location.hash.slice(1))
  let shelf = 'project'
  const queries = { project: '', library: '' }
  const previewFilter = $('showPreviews')
  let previewsOnly = false
  previewFilter.disabled = false
  function togglePreviews() {
    previewsOnly = !previewsOnly
    buildFiles()
    files.querySelector('.files-scroll').scrollTop = 0
    say(previewsOnly ? 'Showing files with previews' : 'Showing all files')
  }
  const say = (msg) => {
    $('live').textContent = msg
  }
  const pageInfo = () => doc.pages[page]
  let scene = -1,
    sample,
    project,
    doc,
    page = 0,
    expanded,
    scale = 1,
    focusButton
  // A visit starts at the requested stage. A manual selection lasts until reload.
  let auto = true,
    visible = false
  let elapsed = 0,
    startedAt = 0,
    tourTimer
  const motions = new Set()
  // One task at a time. The conversation stays readable for at least four seconds.
  const duration = () => (sample.key === 'diagrams' || sample.key === 'proposals' ? 5950 : 5550)
  let upcoming
  function firstPage(i) {
    const next = sourceCatalog[workspaceFiles(stories[i].key).result.id]
    return next.pages[next.active || 0]
  }
  function frameImage(p) {
    if (p.layout === 'web' || p.passage) return
    return p.thumbnail || p.image
  }
  function needsImage(p) {
    return !!frameImage(p)
  }
  function warmNext() {
    if (upcoming) return
    const i = (scene + 1) % stories.length
    const p = firstPage(i)
    const source = frameImage(p)
    const job = (upcoming = { i, ready: !needsImage(p), failed: false })
    if (!source) return
    // Keep just the next frame in memory. A late decode cannot replace a visitor's selection.
    const image = (job.image = new Image())
    image.fetchPriority = 'low'
    image.decoding = 'async'
    function settled() {
      if (upcoming === job && elapsed >= duration()) syncTimer()
    }
    const done = () => {
      job.ready = true
      settled()
    }
    image.onload = () => (image.decode ? image.decode().then(done, done) : done())
    image.onerror = () => {
      job.failed = true
      settled()
    }
    if (p.previewSet) {
      image.sizes = previewSizes
      image.srcset = p.previewSet
    }
    image.src = source
  }
  function advance() {
    warmNext()
    let next = upcoming.i
    if (!upcoming.ready) {
      // A failed request or stalled decode must not hold up the rest of the tour.
      if (!upcoming.failed && elapsed < duration() + 1250) return
      while (next !== scene && needsImage(firstPage(next))) next = (next + 1) % stories.length
      if (next === scene) {
        elapsed = 0
        upcoming = null
        return
      }
    }
    // Keep the shared link intact while the requested example is still on screen.
    if (currentHash() === scene) {
      try {
        history.replaceState(history.state, '', location.pathname + location.search)
      } catch {}
    }
    setScene(next, true)
  }
  function ensureVisible(parent, target, animated = false) {
    if (!target || parent.scrollWidth <= parent.clientWidth) return
    const box = parent.getBoundingClientRect(),
      item = target.getBoundingClientRect()
    if (item.left < box.left - 0.5 || item.right > box.right + 0.5) {
      const x =
        parent.scrollLeft + (item.x - box.x - (box.width - item.width) / 2) / layoutScale(parent)
      parent.scrollTo({ left: x, behavior: animated && !reduced.matches ? 'smooth' : 'instant' })
    }
  }
  function stopMotion() {
    for (const a of motions) a.cancel()
    motions.clear()
  }
  function motion(el, frames, length = 450, delay = 0, easing = 'cubic-bezier(.22,.66,.26,1)') {
    if (!el || reduced.matches || !el.animate) return
    const a = el.animate(frames, { duration: length, delay, easing, fill: 'backwards' })
    motions.add(a)
    a.onfinish = a.oncancel = () => motions.delete(a)
  }
  function playing() {
    return !signal.aborted && auto && visible && !document.hidden && !reduced.matches
  }
  // A visitor already scrolling past the workspace needs the next section
  // before the next slide. Only defer speculation, never a requested page.
  let scrollSettlesAt = 0
  window.addEventListener('scroll', () => {
    if (visible && auto && !upcoming) scrollSettlesAt = performance.now() + 240
  }, { signal, passive: true })
  // CSS draws the progress tint. The timer only wakes for preloading,
  // advancing, or the bounded grace period for a late image.
  function syncTimer() {
    clearTimeout(tourTimer)
    const now = performance.now()
    if (startedAt) elapsed += now - startedAt
    startedAt = 0
    const warmAt = Math.min(2200, Math.max(1100, elapsed + scrollSettlesAt - now))
    if (playing() && !preview.hasAttribute('data-waiting')) {
      if (elapsed >= warmAt && !navigator.connection?.saveData) warmNext()
      if (elapsed >= duration()) advance()
    }
    const running = playing() && !preview.hasAttribute('data-waiting')
    ex.toggleAttribute('data-running', running)
    ex.toggleAttribute('data-tour', auto && !reduced.matches)
    if (!running) return
    startedAt = performance.now()
    const preload = !upcoming && elapsed < warmAt && !navigator.connection?.saveData
    const deadline = preload ? warmAt : elapsed < duration() ? duration() : duration() + 1250
    tourTimer = setTimeout(syncTimer, Math.max(1, deadline - elapsed))
  }
  function inspectProject() {
    stopMotion()
    if (!auto) return
    auto = false
    syncTimer()
  }
  reduced.addEventListener(
    'change',
    () => {
      if (reduced.matches) {
        stopMotion()
      }
      syncTimer()
    },
    { signal },
  )
  const visibility = new IntersectionObserver(
    (entries) => {
      const entry = entries.filter((e) => e.target === app).pop()
      if (!entry) return
      const minHeight = Math.min(112, innerHeight * 0.19)
      const next = entry.isIntersecting && entry.intersectionRect.height >= minHeight - 1
      if (next === visible) return
      visible = next
      syncTimer()
    },
    { threshold: Array.from({ length: 101 }, (_, i) => i / 100) },
  )
  visibility.observe(app)
  // The marker moves with the page, never with the scaled or sticky content.
  // Only crossing the reading position updates the DOM, in either direction.
  const zoom = new IntersectionObserver(([entry]) => {
    ex.toggleAttribute('data-reading', entry.boundingClientRect.bottom <= 0)
    ex.setAttribute('data-zoom-ready', '')
  })
  zoom.observe(ex.querySelector('.workspace-trigger'))
  // Moving over the preview or pressing a control is intentional. A wheel
  // gesture can also bring it under the cursor without any pointer movement.
  function explore(e) {
    if (e.type === 'pointermove' && !(e.movementX || e.movementY)) return
    if (!app.hasAttribute('data-exploring')) app.setAttribute('data-exploring', '')
  }
  app.addEventListener('pointermove', explore, { signal })
  app.addEventListener('pointerdown', explore, { capture: true, signal })
  app.addEventListener('pointerleave', () => app.removeAttribute('data-exploring'), { signal })
  // Hover, scrolling and Tab navigation leave the clock alone. Mouse presses
  // stop immediately. Touch uses click so swiping past the demo cannot stop it.
  function onInteraction(event) {
    if (event.target.closest('#models, #modelTip, #modelChoice, #modelOptions')) return
    if (event.type === 'pointerdown' && (event.button !== 0 || event.pointerType === 'touch')) return
    if (event.type === 'keydown' && (event.key === 'Tab' || event.key === 'Escape' ||
        event.metaKey || event.ctrlKey || event.altKey || event.key === 'Shift')) return
    inspectProject()
  }
  for (const element of [tabs, app]) {
    for (const type of ['pointerdown', 'click', 'keydown', 'input']) {
      element.addEventListener(type, onInteraction, { capture: true, signal })
    }
  }
  document.addEventListener('visibilitychange', syncTimer, { signal })

  const picker = tabs.parentElement
  function fitTabs() {
    if (!tabs.clientWidth) return
    const minimum = parseFloat(getComputedStyle(picker).getPropertyValue('--slot-min'))
    const count = Math.max(1, Math.min(stories.length, Math.floor(tabs.clientWidth / minimum)))
    tabs.style.setProperty('--slots', count)
    ensureVisible(tabs, tabs.children[scene])
  }
  const tabSize = new ResizeObserver(fitTabs)
  tabSize.observe(tabs)
  let viewportWidth = innerWidth
  function syncMobile() {
    // Only reframe a visible panel on width changes. The soft keyboard and
    // collapsing address bar must not move an editor as the user types.
    const resized = viewportWidth !== innerWidth
    viewportWidth = innerWidth
    if (reader.open && detail.open !== narrow.matches) reader.close()
    if (!narrow.matches && detail.open) detail.close()
    if (resized && detail.open) {
      const bounds = detail.getBoundingClientRect()
      if (bounds.bottom > 0 && bounds.top < innerHeight) {
        alignWorkspace()
        if (detail.dataset.pane === 'agent') fitAnswer()
      }
    }
    app.inert = reader.open || (narrow.matches && !detail.open)
  }
  window.addEventListener('resize', syncMobile, { passive: true, signal })
  narrow.addEventListener('change', syncMobile, { signal })
  function setDestination(link, href) {
    link.dataset.destination = href
    link.href = demoDestination(href, narrow.matches)
  }
  narrow.addEventListener(
    'change',
    () => {
      for (const link of root.querySelectorAll('a[data-destination]'))
        setDestination(link, link.dataset.destination)
    },
    { signal },
  )
  syncMobile()
  for (const tab of tabs.children) tab.disabled = false
  function selectExample(i) {
    inspectProject()
    if (i !== scene) setScene(i)
    else ensureVisible(tabs, tabs.children[i], true)
  }
  function activate(i, focus = false) {
    selectExample(i)
    if (focus) tabs.children[i].focus({ preventScroll: true })
    try {
      history.replaceState(history.state, '', '#' + sample.key)
    } catch {}
  }

  function stepBy(delta) {
    activate((scene + delta + stories.length) % stories.length)
  }
  for (const button of picker.querySelectorAll('[data-step]')) button.disabled = false

  // These native controls can be ready before React hydrates the page. Listen
  // above React's document capture without cancelling unrelated events.
  window.addEventListener(
    'click',
    (e) => {
      if (e.defaultPrevented || !(e.target instanceof Element) || !root.contains(e.target)) return
      const button = e.target.closest('button:enabled')
      if (!button) return
      if (tabs.contains(button)) activate(Number(button.dataset.id))
      else if (picker.contains(button) && button.hasAttribute('data-step')) stepBy(Number(button.dataset.step))
      else if (areas.contains(button)) openProject(button)
      else if (choices.contains(button)) showPane(button.dataset.pane)
      else if (button === previewFilter) togglePreviews()
      else if (button.id === 'expand') openReader(button)
      else if (button.id === 'quit') reader.close()
      else if (button.id === 'closeProject') detail.close()
    },
    { capture: true, signal },
  )
  window.addEventListener(
    'keydown',
    (e) => {
      if (e.defaultPrevented || !(e.target instanceof Element) || !tabs.contains(e.target)) return
      if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return
      const go = {
        ArrowRight: (scene + 1) % stories.length,
        ArrowLeft: (scene + stories.length - 1) % stories.length,
        Home: 0,
        End: stories.length - 1,
      }
      if (Object.prototype.hasOwnProperty.call(go, e.key)) {
        e.preventDefault()
        activate(go[e.key], true)
      }
    },
    { capture: true, signal },
  )
  window.addEventListener(
    'hashchange',
    () => {
      const id = currentHash()
      if (id < 0) return
      selectExample(id)
      // A stage hash identifies a demo state, not an element the browser can scroll to.
      alignWorkspace()
    },
    { signal },
  )
  let positions = new WeakMap()
  function setScene(i, fromTimer = false) {
    positions = new WeakMap()
    if (reader.open) reader.close()
    if (detail.open) detail.close()
    stopMotion()
    scene = i
    elapsed = 0
    sample = stories[scene]
    tabs.style.setProperty('--duration', duration() + 'ms')
    bench.reset(sample, fromTimer)
    shelf = 'project'
    queries.project = queries.library = ''
    previewsOnly = false
    project = workspaceFiles(sample.key)
    for (const entry of project.entries.values()) {
      if (!entry.href) Object.assign(entry, sourceCatalog[entry.id])
      const workedExample = entry.examplesByTopic?.[sample.key]
      if (workedExample) entry.pages = [workedExample, ...entry.pages.slice(1)]
    }
    upcoming = null
    for (const [j, tab] of [...tabs.children].entries()) {
      const selected = i === j
      tab.setAttribute('aria-selected', String(selected))
      tab.tabIndex = selected ? 0 : -1
    }
    ensureVisible(tabs, tabs.children[i], true)
    app.removeAttribute('aria-labelledby')
    app.setAttribute('aria-label', sample.title)
    app.dataset.story = sample.key
    expanded = {}
    filter.value = ''
    $('reset').hidden = true
    files.querySelector('.files-scroll').scrollTop = 0
    listProject()
    choose(project.result, undefined, false)
    renderThread()
    syncSources()
    arrive()
    if (!fromTimer && !auto) say(projectName + ' · ' + sample.topic)
  }
  function listProject() {
    const n = visibleFiles(project.project).count + visibleFiles(project.library).count
    $('projectTitle').textContent = projectName
    const areas = $('inspectAreas').children
    areas[0].setAttribute('aria-label', 'Browse ' + n + ' files in ' + projectName)
    areas[2].setAttribute('aria-label', 'Read the conversation about ' + sample.topic)
    buildFiles()
  }
  // Keep the preview visible throughout the change of stage.
  function arrive() {
    const reveal = (el, delay, distance = 0, duration = 200) =>
      motion(
        el,
        [
          { opacity: 0, transform: 'translateY(' + distance + 'px)', visibility: 'hidden' },
          { opacity: 1, transform: 'none', visibility: 'visible' },
        ],
        duration,
        delay,
      )
    reveal(thread.querySelector('.question'), 0, 4, 165)
    reveal(thread.querySelector('.reply'), 145, 4, 220)
    reveal(thread.querySelector('.response-meta'), 290)
    reveal($('folders').querySelector('[aria-current="true"]'), 330)
    motion($('middle'), [{ opacity: 0.78 }, { opacity: 1 }], 210)
    reveal(starters, 470, 3)
    reveal(agent.querySelector('.encryption-note'), 490)
    if ($('modelOptions').hidden) reveal(agent.querySelector('.composer'), 490)
    preview
      .querySelectorAll('.highlight')
      .forEach((mark, i) =>
        motion(
          mark,
          [{ clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0 0 0)' }],
          410,
          840 + 230 * i,
        ),
      )
  }
  function expandPath(item) {
    for (const parent of item.path) expanded[parent] = true
  }
  function locateInTree(item) {
    bench.revealFileTab()
    shelf = item.shelf
    filter.value = ''
    expandPath(item)
    buildFiles()
  }
  function revealFile() {
    const row = $('folders').querySelector('[aria-current="true"]')
    if (!row?.offsetHeight) return
    const scroll = files.querySelector('.files-scroll')
    const top =
      (row.getBoundingClientRect().top - scroll.getBoundingClientRect().top) / layoutScale(scroll)
    if (top < 0 || top > scroll.clientHeight - row.offsetHeight)
      scroll.scrollTop += top - (scroll.clientHeight - row.offsetHeight) / 2
  }
  function choose(item, at, animate = true) {
    if (!item) return
    bench.remember()
    doc = item
    if (item.web && at !== undefined) delete item.route
    if (at !== undefined && item.pages[at] && at !== item.readerIndex) delete item.readerPage
    page = Math.max(0, Math.min(item.pages.length - 1, at ?? item.start ?? item.active ?? 0))
    $('previewName').innerHTML = documentName(doc)
    $('inspectAreas').children[1].setAttribute('aria-label', 'Preview ' + doc.file)
    bench.show(doc)
    syncSources()
    for (const row of $('folders').querySelectorAll('[data-file]'))
      row.setAttribute('aria-current', String(row.dataset.file === doc.id))
    revealFile()
    renderViewer(preview)
    if (animate) {
      say(doc.file + ' · ' + pageInfo().label)
      motion(
        preview.querySelector('.surface'),
        [
          { opacity: 0.58, transform: 'translateY(4px)' },
          { opacity: 1, transform: 'none' },
        ],
        275,
      )
    }
  }
  function showDocument(item, at) {
    if (!item) return
    if (at !== undefined) {
      delete item.readerPage
      if (item.continuous) positions.delete(item)
    }
    locateInTree(item)
    choose(item, at ?? bench.position(item))
  }
  function buildFiles() {
    $('reset').hidden = !filter.value
    const sets = $('fileSets')
    queries[shelf] = filter.value
    filter.setAttribute('aria-label', 'Search ' + shelf + ' files and folders')
    previewFilter.hidden = false
    previewFilter.setAttribute('aria-pressed', String(previewsOnly))
    previewFilter.dataset.hint = previewsOnly ? 'Show all files' : 'Show only files with previews'
    previewFilter.setAttribute('aria-label', previewFilter.dataset.hint)
    let content
    for (const tab of sets.children) {
      const key = tab.dataset.shelf
      const { items, count } = visibleFiles(project[key], queries[key], previewsOnly)
      tab.disabled = false
      tab.setAttribute('aria-pressed', String(key === shelf))
      tab.querySelector('span').textContent = count
      if (key === shelf)
        content = renderFiles(
          items,
          bench.isOpen() ? doc?.id : undefined,
          expanded,
          !!queries[key].trim(),
        )
    }
    $('folders').innerHTML = content || '<p class="empty">No matching files.</p>'
    bench.rows(shelf)
    for (const link of $('folders').querySelectorAll('a.file')) setDestination(link, link.href)
  }
  $('fileSets').onclick = (e) => {
    const tab = e.target.closest('[data-shelf]')
    if (!tab || shelf === tab.dataset.shelf) return
    shelf = tab.dataset.shelf
    filter.value = queries[shelf]
    files.querySelector('.files-scroll').scrollTop = 0
    buildFiles()
    revealFile()
    if (e.detail === 0)
      $('fileSets').querySelector('[aria-pressed="true"]').focus({ preventScroll: true })
  }
  filter.addEventListener(
    'input',
    () => {
      files.querySelector('.files-scroll').scrollTop = 0
      buildFiles()
    },
    { signal },
  )
  filter.addEventListener(
    'keydown',
    (e) => {
      if (e.key === 'Escape' && filter.value) {
        e.preventDefault()
        e.stopPropagation()
        filter.value = ''
        buildFiles()
        revealFile()
      }
    },
    { signal },
  )
  $('reset').onclick = () => {
    filter.value = ''
    filter.focus()
    buildFiles()
    revealFile()
  }
  $('folders').onclick = (e) => {
    const el = e.target.closest('button')
    if (!el) return
    if (el.hasAttribute('data-file')) {
      const f = project.entries.get(el.dataset.file)
      if (!f || f.href || f.shelf !== shelf) return
      // A search temporarily opens every match. Keep just the chosen path open on clear.
      if (filter.value.trim()) expandPath(f)
      if (f === doc && bench.restorePreview()) return
      if (f !== doc || !bench.isOpen()) choose(f, bench.position(f))
      else if (!detail.open) openReader(el)
      if (detail.open) showPane('middle', true)
      return
    }
    if (el.dataset.prefix) {
      const prefix = el.dataset.prefix,
        flag = el.getAttribute('aria-expanded') !== 'true'
      if (!filter.value.trim()) expanded[prefix] = flag
      el.setAttribute('aria-expanded', String(flag))
      $('group-' + prefix).hidden = !flag
    }
  }

  // Keep one live workspace. The panorama has three large hit areas, so a
  // tap always opens a readable pane instead of activating a miniature control.
  const areas = $('inspectAreas')
  const choices = $('paneChoices')
  let opener
  function layoutScale(node) {
    // A transform on the whole preview also scales viewport coordinates.
    // Read the ratio only when locating a file, tab or cell, never on scroll.
    return node.offsetWidth ? node.getBoundingClientRect().width / node.offsetWidth || 1 : 1
  }
  function sizeStage() {
    if (!narrow.matches || !stage.clientWidth) return
    const base = parseFloat(getComputedStyle(stage).getPropertyValue('--desk-width'))
    if (!base) return
    stage.style.setProperty('--desk-scale', String(stage.clientWidth / base))
  }
  const stageSize = new ResizeObserver(sizeStage)
  stageSize.observe(stage)
  narrow.addEventListener('change', sizeStage, { signal })
  sizeStage()

  function fitAnswer() {
    // On very short screens make the conclusion the first thing in view.
    // Leave existing scroll positions and open references alone.
    if (thread.scrollTop || thread.querySelector('.process[open]')) return
    const box = thread.getBoundingClientRect()
    const reply = thread.querySelector('.reply').getBoundingClientRect()
    if (reply.bottom > box.bottom)
      thread.scrollTop = (reply.top - box.top - 12) / layoutScale(thread)
  }
  function showPane(id, focus = false) {
    if (id === 'middle' && !bench.isOpen()) showDocument(doc, page)
    if (reader.open) reader.close()
    detail.dataset.pane = id
    for (const button of choices.children) {
      const selected = button.dataset.pane === id
      button.setAttribute('aria-pressed', String(selected))
      $(button.dataset.pane).inert = !selected
      if (selected && focus) button.focus({ preventScroll: true })
    }
    if (id === 'middle') preview.querySelector('.viewport')?._locateFlow?.()
    if (id === 'agent') {
      fitAnswer()
      showOverflow()
    }
    if (id === 'files') requestAnimationFrame(revealFile)
  }
  function placeWorkspace(parent) {
    // Keep ProjectHub's iframe and its current route alive on DOM moves.
    if (parent.moveBefore) parent.moveBefore(app, parent === stage ? areas : null)
    else {
      parent.insertBefore(app, parent === stage ? areas : null)
      if (doc.web) {
        renderViewer(preview)
        bench.syncMode()
      }
    }
  }
  function openProject(button) {
    if (!narrow.matches || detail.open) return
    inspectProject()
    opener = button
    app.inert = false
    placeWorkspace($('projectContent'))
    stage.after(detail)
    detail.show()
    showPane(button.dataset.pane)
    alignWorkspace()
    $('closeProject').focus({ preventScroll: true })
  }
  for (const button of areas.children) button.disabled = false
  function alignWorkspace() {
    const bounds = ex.getBoundingClientRect()
    if (bounds.top < 70 || bounds.bottom > innerHeight)
      ex.scrollIntoView({ block: 'start', behavior: 'instant' })
  }
  detail.addEventListener(
    'close',
    () => {
      if (detail.open) return
      if (reader.open) reader.close()
      for (const button of choices.children) $(button.dataset.pane).inert = false
      app.inert = narrow.matches
      placeWorkspace(stage)
      sizeStage()
      preview.querySelector('.viewport')?._locateFlow?.()
      if (narrow.matches && ex.getBoundingClientRect().bottom > 0) alignWorkspace()
      if (!picker.contains(document.activeElement)) {
        const target = narrow.matches ? opener : tabs.children[scene]
        target?.focus({ preventScroll: true })
      }
      syncTimer()
    },
    { signal },
  )
  let origin
  areas.addEventListener(
    'touchstart',
    (event) => {
      origin = event.touches.length === 1 ? event.touches[0] : null
    },
    { signal, passive: true },
  )
  areas.addEventListener(
    'touchcancel',
    () => {
      origin = null
    },
    { signal, passive: true },
  )
  areas.addEventListener(
    'touchend',
    (event) => {
      const point = event.changedTouches[0]
      if (!origin || !point) return
      const distance = origin.clientX - point.clientX
      const dy = origin.clientY - point.clientY
      origin = null
      if (Math.abs(distance) < Math.max(38, Math.abs(dy) * 1.45)) return
      stepBy(Math.sign(distance))
    },
    { signal, passive: true },
  )
  const thread = $('thread')
  const agent = $('agent')
  const starters = $('starters')
  $('toBottom').onclick = () => {
    thread.scrollTo({ top: thread.scrollHeight, behavior: reduced.matches ? 'instant' : 'smooth' })
  }
  function showOverflow() {
    const moreBelow = thread.scrollHeight - thread.scrollTop - thread.clientHeight > 3
    $('toBottom').hidden = thread.hidden || !moreBelow
    thread.classList.toggle('more-above', thread.scrollTop > 3)
    thread.classList.toggle('more-below', moreBelow)
  }
  const threadSize = new ResizeObserver(() => {
    showOverflow()
  })
  threadSize.observe(thread)
  thread.addEventListener('scroll', showOverflow, { passive: true, signal })
  thread.addEventListener(
    'toggle',
    ({ target }) => {
      // Reveal the opened details within the chat, without scrolling the page
      // or moving the summary out of reach on a short screen.
      if (target.matches('.process[open]')) {
        const box = thread.getBoundingClientRect()
        const panel = target.getBoundingClientRect()
        const delta = Math.min(panel.top - box.top - 8, panel.bottom - box.bottom + 16)
        if (delta > 0) thread.scrollTop += delta / layoutScale(thread)
      }
      showOverflow()
    },
    { capture: true, signal },
  )
  document.fonts.ready.then(showOverflow)
  function sectionName(item, index) {
    if (item.web === 'prototype' && item.route) {
      const section = item.route.split('/')[1]
      if (section === 'project-dashboard') return item.pages[0].label
      if (section === 'project-detail') return item.pages[1].label
      if (section === 'progress-sharing' && item.route.split('/')[2]) return item.pages[2].label
      return section.replaceAll('-', ' ').replace(/^./, (first) => first.toUpperCase())
    }
    return item.pages[index].label
  }
  function syncSources() {
    for (const button of agent.querySelectorAll('[data-source]')) {
      const source = project.entries.get(button.dataset.source)
      if (!source) continue
      const at = button.dataset.sourcePage
      const target = at === undefined ? undefined : source.pages[Number(at)]
      const here = bench.isOpen() && source === doc && (!target || Number(at) === page)
      button.setAttribute('aria-current', String(here))
      const label = target ? source.label + ' · ' + target.label : source.label
      const hint = (here ? 'Viewing ' : 'Preview ') + label
      button.dataset.hint = hint
      button.setAttribute('aria-label', target ? button.textContent + ', ' + hint : hint)
    }
  }
  // Use the existing file tabs. Opening a reference never replaces the conversation.
  agent.addEventListener(
    'click',
    (event) => {
      const button = event.target.closest('button[data-source]')
      if (!button) return
      const source = project.entries.get(button.dataset.source)
      if (!source || source.href) return
      const sourcePage = button.dataset.sourcePage
      if (sourcePage !== undefined) showDocument(source, Number(sourcePage))
      else if (source !== doc || !bench.isOpen()) showDocument(source)
      else bench.restorePreview()
      if (detail.open) showPane('middle', true)
    },
    { signal },
  )
  agent.addEventListener(
    'keydown',
    (event) => {
      if (event.key !== 'Escape' || event.defaultPrevented) return
      const details = event.target.closest('.process[open]')
      if (!details) return
      event.preventDefault()
      event.stopPropagation()
      details.open = false
      details.querySelector('summary').focus({ preventScroll: true })
    },
    { signal },
  )
  function renderThread() {
    thread.innerHTML = conversation(sample, sourceChips(project))
    thread.append(starters)
    const hint = sample.previewChoices ? 'View the relevant page' : 'Use this question'
    starters.innerHTML = sample.choices
      .map(
        ([label, prompt]) =>
          `<button type="button" class="suggestion" data-prompt="${html(prompt)}" data-hint="${hint}">${html(label)}${icon('insert')}</button>`,
      )
      .join('')
    thread.scrollTop = 0
    requestAnimationFrame(showOverflow)
  }

  function pageView(p, isLarge) {
    if (doc.web) return '<div class="web-document"></div>'
    if (p.access && !isLarge) {
      const rows = p.access.rows
        .map(
          ([label, detail]) =>
            '<span class="rule-line' +
            (label === 'Select context' ? ' is-focus' : '') +
            '"><span>' +
            html(label) +
            '</span><span>' +
            html(detail) +
            '</span></span>',
        )
        .join('')
      return (
        '<button type="button" class="paper access-page" data-zoom="true" aria-label="Enlarge illustrated page 16" data-hint="Enlarge deployment diagram">' +
        '<span class="network-figure"><img ' + previewAttributes(p) + 'src="' +
        html(p.image) +
        '" alt="Secure on-premises deployment network topology"></span>' +
        '<b>' +
        html(p.access.section) +
        '</b><span class="rule-extract">' +
        rows +
        '</span></button>'
      )
    }
    if (p.passage && !isLarge) {
      const sentence = p.passage.indexOf('. ') + 1
      return (
        '<button class="paper reading-page" data-zoom="true" data-hint="Open the original page" aria-label="Open original ' +
        html(p.label) +
        '"><span class="document-extract"><span class="doc-imprint">' +
        html(p.sub) +
        '</span><strong>' +
        html(p.heading) +
        '</strong><span class="doc-paragraph">' +
        html(p.prior) +
        '</span><span class="doc-paragraph"><mark>' +
        html(p.passage.slice(0, sentence)) +
        '</mark>' +
        html(p.passage.slice(sentence)) +
        '</span><span class="doc-paragraph' +
        (p.next.startsWith('8 ') ? ' section-label' : '') +
        '">' +
        html(p.next) +
        '</span></span></button>'
      )
    }
    if (p.layout === 'excerpt') {
      const body = p.lines
        .map((line, i) => {
          if (!p.meeting) return '<span class="doc-paragraph">' + rich(line) + '</span>'
          const [speaker, words] = line.slice(2).split(':** ')
          const split = words.indexOf('. ') + 1
          return (
            '<span class="doc-paragraph"><b>' +
            html(speaker) +
            '</b>' +
            (i === 1
              ? '<mark>' + html(words.slice(0, split)) + '</mark>' + html(words.slice(split))
              : html(words)) +
            '</span>'
          )
        })
        .join('')
      const content =
        '<span class="document-extract"><span class="doc-imprint">' +
        html(p.label) +
        '</span><strong>' +
        html(p.title) +
        '</strong>' +
        body +
        '</span>'
      const links = (p.related ?? [])
        .filter(([id, index]) => project.entries.get(id)?.pages?.[index])
        .map(([id, index, label], n) =>
          '<button type="button" data-cite="' + html(id) + '" data-section="' + index +
          '"><sup>' + (n + 1) + '</sup>' + html(label) + '</button>',
        )
      const notes = links.length
        ? '<div class="doc-citations" role="group" aria-label="Related documents">' +
          links.join('') + '</div>'
        : ''
      const excerpt = isLarge
        ? content
        : '<button type="button" class="read-excerpt" data-zoom="true" data-hint="Enlarge excerpt" aria-label="Enlarge ' +
          html(p.title) + '">' + content + '</button>'
      return '<div class="paper reading-page">' + excerpt + notes + '</div>'
    }

    if (p.layout === 'sheet') {
      // A worked example reuses the same evidence as its project workbook.
      if (!p.sourceSheet) return spreadsheet(p, isLarge)
      const [id, index] = p.sourceSheet
      return spreadsheet({ ...sourceCatalog[id].pages[index], ...p }, isLarge)
    }
    const src = (!isLarge && p.thumbnail) || p.image
    const image =
      '<img decoding="async" ' +
      (doc.continuous ? 'width="17" height="22" ' : '') +
      (doc.continuous && p !== pageInfo() ? 'data-page-src="' : (isLarge ? '' : previewAttributes(p)) + 'src="') +
      html(src) +
      '" alt="' +
      html(p.caption) +
      '" draggable="false">'
    const focus = highlight(p.focus) + highlight(p.compare)
    if (isLarge || p.layout === 'flow') return '<div class="paper">' + image + focus + '</div>'
    return (
      '<button class="paper" data-zoom="true" data-hint="Enlarge ' +
      html(p.label) +
      '" aria-label="Enlarge ' +
      html(p.label) +
      '. ' +
      html(p.caption) +
      '">' +
      image +
      focus +
      '</button>'
    )
  }
  function pagination(p) {
    if (p.layout === 'flow') {
      return (
        '<div class="navigator"><button class="minimap" aria-label="Navigate diagram. Use left and right arrows to pan, or press Enter to reset the view." data-hint="Jump to a section"><img alt="" src="' +
        p.image +
        '" draggable="false"><i></i></button><div class="nav-controls"><button class="square back" data-step="-1"' +
        attrs('Pan left') +
        '>' +
        icon('left') +
        '</button><button class="flow-view">Full diagram</button><button class="square forth" data-step="1"' +
        attrs('Pan right') +
        '>' +
        icon('right') +
        '</button></div></div>'
      )
    }
    const pages = doc.pages
    if (pages.length === 1)
      return p.layout === 'page' && /^Page [0-9]/.test(p.label)
        ? '<div class="doc-info"><span>' + html(p.label) + '</span></div>'
        : ''
    const list = pages
      .map((item, j) => {
        const description = item.label + (item.caption ? ' · ' + item.caption : '')
        // A new button receives focus after every page turn. Keep its accessible
        // name without popping a tooltip over the page or the phone navigation.
        const pageAttrs = j === page || narrow.matches
          ? ' aria-label="' + html(description) + '"'
          : attrs(description)
        const tile =
          doc.web === 'prototype' && j === 1
            ? '<span class="project-prefix">Project&nbsp;</span>details'
            : html(item.label)
        return (
          '<button data-at="' +
          j +
          '" aria-pressed="' +
          (j === page) +
          '"' +
          pageAttrs +
          '>' +
          tile +
          '</button>'
        )
      })
      .join('')
    return (
      '<div class="page-nav">' +
      '<div class="sheets" role="group" aria-label="' +
      (p.layout === 'sheet' ? 'Worksheets' : 'Preview sections') +
      '">' +
      list +
      '</div></div>'
    )
  }
  // The guidance for a document points to the initial excerpt. Once a reader
  // scrolls away, keep their spot across pane changes and visits to a source.
  function keepPlace(area, section) {
    const layout = area._layout
    let x = area.scrollLeft,
      y = area.scrollTop
    let width = area.clientWidth,
      height = area.clientHeight
    function restore() {
      if (!area.clientWidth || !area.clientHeight) return
      width = area.clientWidth
      height = area.clientHeight
      layout?.()
      const saved = positions.get(section)
      if (saved) {
        area.scrollLeft = saved.left * (area.scrollWidth - area.clientWidth)
        area.scrollTop = saved.top * (area.scrollHeight - area.clientHeight)
      }
      x = area.scrollLeft
      y = area.scrollTop
    }
    area._layout = restore
    if (positions.has(section)) restore()
    area.addEventListener(
      'scroll',
      () => {
        if (
          !area.isConnected ||
          !area.clientHeight ||
          !area.clientWidth ||
          area.clientWidth !== width ||
          area.clientHeight !== height ||
          (area.scrollLeft === x && area.scrollTop === y)
        )
          return
        x = area.scrollLeft
        y = area.scrollTop
        positions.set(section, {
          left: x / Math.max(1, area.scrollWidth - area.clientWidth),
          top: y / Math.max(1, area.scrollHeight - area.clientHeight),
        })
      },
      { passive: true },
    )
  }
  const viewerSize = new ResizeObserver((entries) => {
    for (const { target } of entries) target.querySelector('.viewport')?._layout?.()
  })
  viewerSize.observe(preview)
  viewerSize.observe(big)
  // Dispose pending images and embedded pages before replacing or closing a view.
  const pendingViews = new Map()
  function watchImage(view, image, settle) {
    const timeout = setTimeout(finish, 7000)
    function clear() {
      clearTimeout(timeout)
      image.removeEventListener('load', finish)
      image.removeEventListener('error', finish)
      pendingViews.delete(view)
    }
    function finish() {
      clear()
      settle()
    }
    image.addEventListener('load', finish)
    image.addEventListener('error', finish)
    pendingViews.set(view, clear)
  }
  // Pages share a scroll container. Reserve image dimensions before lazy loads
  // so an offscreen scan cannot displace the active page or its citation.
  function renderDocument(view, isLarge, name) {
    const file = doc
    view.dataset.layout = 'page'
    view.dataset.focus = file.pages[0].project || ''
    view.innerHTML =
      '<div class="viewport scroller" tabindex="0" role="region" aria-label="' + name +
      '"><div class="surface document-stack">' +
      file.pages.map((p) => pageView(p, isLarge) + pageCaption(p)).join('') + '</div></div>'
    const area = view.firstElementChild
    const pages = Array.from(area.querySelectorAll('.document-stack > .paper'))
    // Native lazy loading uses the outer viewport's large lookahead. Limit
    // prefetch to pages near the visible slice of this nested document.
    function reveal(paper) {
      const image = paper.querySelector('img[data-page-src]')
      if (!image) return
      image.src = image.dataset.pageSrc
      image.removeAttribute('data-page-src')
    }
    const deferred = pages.filter((paper) => paper.querySelector('img[data-page-src]'))
    if (deferred.length && 'IntersectionObserver' in window) {
      const near = new IntersectionObserver((entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue
          reveal(entry.target)
          near.unobserve(entry.target)
        }
      }, { root: area, rootMargin: '80px 0px' })
      for (const paper of deferred) near.observe(paper)
      pendingViews.set(view, () => {
        near.disconnect()
        pendingViews.delete(view)
      })
    } else deferred.forEach(reveal)
    const counter = !isLarge && $('inlineTools').querySelector('.page-value')
    function showNumber(index) {
      if (counter) counter.textContent = 'Page ' + pageNumber(file.pages[index]) + ' of ' + file.pageCount
    }
    showNumber(page)
    pages.forEach((paper, index) => {
      paper.dataset.docPage = index
    })
    if (isLarge) applyZoom(1, true)
    const key = area.firstElementChild
    const positionKey = isLarge ? key : file
    function locate(index, restore = false) {
      const paper = pages[index]
      if (!paper) return
      reveal(paper)
      showNumber(index)
      if (!area.clientHeight || !area.isConnected) return
      const entry = file.pages[index]
      const saved = restore && positions.get(positionKey)
      let offset = -12
      if (saved && saved.index === index) {
        offset = saved.offset * paper.offsetHeight
      } else if (entry.access) {
        if (isLarge) offset = paper.offsetHeight * 0.185
      } else if (entry.anchor) {
        offset = Math.max(-12, paper.offsetHeight * entry.anchor - area.clientHeight * 0.17)
      } else if (entry.focus) {
        const target = (entry.focus[1] + entry.focus[3] / 2) * paper.offsetHeight
        offset = Math.max(-12, target - area.clientHeight * 0.42)
      }
      area.scrollTop = paper.offsetTop + offset
      positions.set(positionKey, { index, offset: (area.scrollTop - paper.offsetTop) / paper.offsetHeight })
    }
    function remember() {
      if (signal.aborted || doc !== file || !area.isConnected || !area.clientHeight ||
          reader.open !== isLarge) return
      const center = area.scrollTop + area.clientHeight / 2
      const index = pages.findLastIndex((p) => p.offsetTop <= center)
      if (index < 0) return
      const paper = pages[index]
      positions.set(positionKey, { index, offset: (area.scrollTop - paper.offsetTop) / paper.offsetHeight })
      if (index !== page) {
        reveal(paper)
        page = index
        showNumber(index)
        delete file.readerPage
        syncSources()
      }
    }
    area._go = locate
    area._layout = () => locate(page, true)
    area._layout()
    area.addEventListener('scroll', remember, { passive: true })
  }
  function renderViewer(view) {
    pendingViews.get(view)?.()
    const p = pageInfo(),
      isLarge = view === big
    const name = html(isLarge && narrow.matches ? doc.label + '.' + doc.ext : doc.file)
    if (isLarge) $('readerName').innerHTML = documentName(doc)
    view.removeAttribute('data-waiting')
    view.dataset.layout = p.layout
    if (doc.continuous) return renderDocument(view, isLarge, name)
    if (p.layout === 'slide') {
      view.dataset.focus = ''
      mountDeck(view, $(isLarge ? 'readingTools' : 'inlineTools'), doc, page, isLarge, (i) => {
        if (isLarge === reader.open && page !== i) {
          page = i
          syncSources()
        }
      })
      if (isLarge) applyZoom(1, true)
      return
    }
    view.dataset.focus = p.project || (p.passage && !isLarge ? 'word' : p.meeting ? 'meeting' : '')
    view.innerHTML =
      '<div class="viewport scroller" role="region" tabindex="0" aria-label="' +
      name +
      ' · ' +
      html(p.label) +
      '"><div class="surface">' +
      pageView(p, isLarge) +
      '</div></div>' +
      pagination(p)
    if (!isLarge && p.passage) view.querySelector('.viewport').scrollTop = 0
    const strip = view.querySelector('.sheets')
    if (strip) {
      ensureVisible(strip, strip.children[page])
      if (p.project === 'matrix') {
        const dim = () =>
          strip.classList.toggle(
            'has-more',
            strip.scrollLeft + strip.clientWidth < strip.scrollWidth - 1,
          )
        strip.addEventListener('scroll', dim, { passive: true })
        dim()
      }
    }
    const area = view.querySelector('.viewport')
    const pgr = view.querySelector('.paper img')
    const ready = () => {
      if (signal.aborted || !area.isConnected) return
      const waiting = view.hasAttribute('data-waiting')
      view.removeAttribute('data-waiting')
      if (waiting && view === preview && auto) syncTimer()
      delete area.dataset.caption
      if (pgr && (!pgr.complete || !pgr.naturalWidth)) {
        const note = document.createElement('div')
        note.className = 'preview-note'
        note.innerHTML =
          '<p>' +
          html(p.caption || p.label) +
          '</p>' +
          '<p role="status">Preview unavailable.</p><button type="button" data-retry>Try again</button>'
        area.replaceChildren(note)
        view.querySelector('.navigator')?.remove()
        return
      }
      if (p.layout === 'flow') initFlow(view, area, isLarge)
      if (isLarge) applyZoom(1, true)
      const target =
        (p.project || p.highlight || p.meeting || p.passage) && area.querySelector('.found, mark')
      if (target) {
        let oldWidth, oldHeight
        const reveal = () => {
          if (oldWidth === area.clientWidth && oldHeight === area.clientHeight) return
          oldWidth = area.clientWidth
          oldHeight = area.clientHeight
          const rect = target.getBoundingClientRect(),
            bounds = area.getBoundingClientRect()
          const cap = area.querySelector('thead')?.offsetHeight || 0
          const ratio = layoutScale(area)
          const top = (rect.top - bounds.top) / ratio + area.scrollTop
          const space = area.clientHeight - cap - rect.height / ratio
          let padding = Math.max(8, space * 0.43)
          if (p.project === 'matrix' && area.clientWidth < 480 && target.previousElementSibling) {
            const prev = target.previousElementSibling.offsetHeight
            if (prev < space - 8) padding = prev
          }
          area.scrollTop =
            !p.project && top + rect.height / ratio < area.clientHeight - 18
              ? 0
              : Math.max(0, top - cap - padding)
        }
        if (!isLarge) area._layout = reveal
        reveal()
      }
      if (
        p.layout === 'page' &&
        (p.focus || p.anchor) &&
        (isLarge || !p.passage)
      ) {
        const position = () => {
          const paper = area.querySelector('.paper')
          if (!paper || !paper.offsetHeight) return
          if (p.anchor) {
            area.scrollTop =
              paper.offsetTop + paper.offsetHeight * p.anchor - area.clientHeight * 0.17
            return
          }
          const target = (p.focus[1] + p.focus[3] / 2) * paper.offsetHeight + paper.offsetTop
          area.scrollTop = Math.max(0, target - area.clientHeight * 0.42)
        }
        if (!isLarge) area._layout = position
        position()
      }
      if (!isLarge && !doc.web && p.layout !== 'flow') keepPlace(area, p)
    }
    if (doc.web) {
      view.setAttribute('data-waiting', '')
      area.dataset.caption = p.label
      const currentDoc = doc
      const site = website(doc.web, page, doc.route)
      // Cache the responsive embed separately from the older fixed-width page.
      if (doc.web === 'prototype') {
        site.src = responsivePrototype(site.src)
        if (!isLarge) site.width = 1620
      }
      function syncWebView(next) {
        area.dataset.route = next.route
        const label = sectionName(doc, page)
        area.setAttribute('aria-label', doc.file + ' · ' + label)
        // The details shortcut targets Chenxi. Other projects have their own links.
        for (const btn of view.querySelectorAll('[data-at]'))
          btn.setAttribute(
            'aria-pressed',
            String(next.routes?.[Number(btn.dataset.at)] === next.route),
          )
      }
      syncWebView(site)
      const mounted = mountWebsite(area.querySelector('.web-document'), site, {
        fillHeight: doc.web === 'prototype',
        fitWidth: doc.web === 'roi',
        responsive: doc.web === 'roi' || (doc.web === 'prototype' && isLarge && narrow.matches),
        ready,
        interact: inspectProject,
        escape: () => {
          if (isLarge) reader.close()
          else if (detail.open) detail.close()
        },
        navigate(route) {
          if (currentDoc !== doc || !area.isConnected) return
          inspectProject()
          const next = website(doc.web, page, route)
          doc.route = next.route
          syncWebView(next)
        },
      })
      pendingViews.set(view, () => {
        mounted.destroy()
        pendingViews.delete(view)
      })
      if (isLarge) area._layout = () => mounted.zoom(scale)
    } else if (pgr && !pgr.complete) {
      view.setAttribute('data-waiting', '')
      area.dataset.caption = p.caption || p.label
      watchImage(view, pgr, ready)
    } else ready()
  }
  function turn(to, focusId) {
    if (to < 0 || to >= doc.pages.length || (page === to && !doc.route)) return
    if (doc.web) delete doc.route
    delete doc.readerPage
    page = to
    syncSources()
    if (doc.continuous) {
      const view = reader.open ? big : preview
      view.querySelector('.viewport')._go(page)
      say(doc.label + ' · ' + pageInfo().label)
      return
    }
    renderViewer(preview)
    if (reader.open) renderViewer(big)
    if (focusId) {
      const container = reader.open ? big : preview
      const btn = container.querySelector(focusId)
      if (btn && !btn.disabled) btn.focus({ preventScroll: true })
      else container.querySelector('[data-at="' + to + '"]')?.focus({ preventScroll: true })
    }
    say(doc.label + ' · ' + pageInfo().label)
  }
  function initFlow(view, area, isLarge) {
    const map = view.querySelector('.minimap'),
      locator = map.querySelector('i'),
      back = view.querySelector('.back'),
      forth = view.querySelector('.forth'),
      button = view.querySelector('.flow-view')
    const center = pageInfo().center ?? 0
    let position
    function update() {
      // WebKit may dispatch a final scroll after the diagram has been closed or replaced.
      if (!area.isConnected || !area.clientWidth) return
      const w = area.scrollWidth
      if (w > area.clientWidth) position = area.scrollLeft / (w - area.clientWidth)
      locator.style.left = (100 * area.scrollLeft) / w + '%'
      locator.style.width = Math.min(100, (100 * area.clientWidth) / w) + '%'
      back.disabled = area.scrollLeft <= 1
      forth.disabled = area.scrollLeft + area.clientWidth >= w - 1
    }
    area.addEventListener('scroll', update, { passive: true })
    // The image follows the viewport height in CSS. Only the horizontal position
    // needs restoring when the window or file pane changes size.
    const fit = (preserve = false) => {
      if (!area.clientWidth || !area.clientHeight) return
      area.scrollLeft = preserve && position != null
        ? position * (area.scrollWidth - area.clientWidth)
        : Math.max(0, area.scrollWidth * center - area.clientWidth / 2)
      update()
    }
    area._layout = () => {
      if (area.classList.contains('overview')) update()
      else fit(true)
    }
    // Moving the workspace into the phone dialog resets native scroll positions.
    area._locateFlow = () => {
      if (!area.classList.contains('overview')) fit()
    }
    fit()
    button.onclick = () => {
      const thumb = area.classList.toggle('overview')
      button.textContent = thumb ? 'Fit height' : 'Full diagram'
      if (isLarge) applyZoom(1, true)
      if (thumb) {
        area.scrollLeft = 0
        update()
      } else fit()
    }
    const seek = (e) => {
      if (area.classList.contains('overview')) button.click()
      const box = map.getBoundingClientRect()
      area.scrollLeft =
        ((e.clientX - box.x) / box.width) * area.scrollWidth - area.clientWidth * 0.5
      update()
    }
    map.onpointerdown = (e) => {
      map.setPointerCapture(e.pointerId)
      seek(e)
    }
    map.onpointermove = (e) => {
      if (map.hasPointerCapture(e.pointerId)) seek(e)
    }
    map.onclick = (e) => {
      if (e.detail !== 0) return
      if (area.classList.contains('overview')) button.click()
      else fit()
    }
    map.onkeydown = (event) => {
      if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
      event.preventDefault()
      event.stopPropagation()
      if (area.classList.contains('overview')) button.click()
      const direction = event.key === 'ArrowRight' ? 1 : -1
      area.scrollBy({
        left: direction * area.clientWidth * 0.74,
        behavior: reduced.matches ? 'instant' : 'smooth',
      })
    }
    if (!isLarge) drag(area, true)
  }
  function drag(el, horizontalOnly = false) {
    let start
    el.onpointerdown = (e) => {
      if (e.button !== 0 || e.pointerType !== 'mouse' || e.target.closest('button,th,td')) return
      if (el.scrollWidth <= el.clientWidth && (horizontalOnly || el.scrollHeight <= el.clientHeight)) return
      start = { x: e.clientX, y: e.clientY, l: el.scrollLeft, t: el.scrollTop }
      el.setPointerCapture(e.pointerId)
      el.classList.add('dragging')
    }
    el.onpointermove = (e) => {
      if (!start || !el.hasPointerCapture(e.pointerId)) return
      el.scrollLeft = start.l + start.x - e.clientX
      if (!horizontalOnly) el.scrollTop = start.t + start.y - e.clientY
    }
    el.onlostpointercapture = () => {
      start = null
      el.classList.remove('dragging')
    }
  }
  function onViewClick(e) {
    const view = e.currentTarget,
      button = e.target.closest('button')
    if (!button) return
    if (button.dataset.cite) {
      const target = project.entries.get(button.dataset.cite)
      if (!target) return
      if (reader.open) reader.close()
      showDocument(target, Number(button.dataset.section))
      preview.querySelector('.viewport')?.focus({ preventScroll: true })
      return
    }
    if (button.hasAttribute('data-retry')) {
      renderViewer(view)
      view.querySelector('.viewport').focus({ preventScroll: true })
      return
    }
    if (button.dataset.zoom) {
      const index = button.closest('[data-doc-page]')?.dataset.docPage
      if (index != null) {
        page = Number(index)
        delete doc.readerPage
        syncSources()
      }
      if (button.dataset.slide != null) page = Number(button.dataset.slide)
      openReader(button)
      return
    }
    if (button.dataset.at != null) {
      const to = +button.dataset.at
      turn(to, '[data-at="' + to + '"]')
    } else if (button.dataset.step != null) {
      const step = +button.dataset.step
      if (pageInfo().layout === 'flow') {
        const area = view.querySelector('.viewport')
        area.scrollBy({
          left: step * area.clientWidth * 0.74,
          behavior: reduced.matches ? 'instant' : 'smooth',
        })
      } else turn(page + step, '[data-step="' + step + '"]')
    }
  }
  let pdf
  function keyPage(e) {
    if (pdf || e.target.matches('input') || e.target.closest('.html-source')) return
    if (e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return
    if (pageInfo().layout === 'slide') {
      const step = {
        ArrowUp: -1,
        ArrowDown: 1,
        ArrowLeft: -1,
        ArrowRight: 1,
        PageDown: 1,
        PageUp: -1,
      }[e.key]
      if (!step) return
      e.preventDefault()
      const area = e.currentTarget.querySelector('.viewport')
      if (e.target.closest('.deck-sheet')) area.focus({ preventScroll: true })
      area._step(step)
      return
    }
    const change = { ArrowLeft: -1, ArrowRight: 1 }[e.key]
    if (!change) return
    const a = e.currentTarget.querySelector('.viewport')
    if (!a) return
    if (a.scrollWidth > a.clientWidth + 1 && !e.target.closest('.sheets')) return
    if (doc.pages.length === 1) return
    e.preventDefault()
    turn(page + change, '[data-at="' + (page + change) + '"]')
  }
  for (const v of [preview, big]) {
    v.addEventListener('click', onViewClick, { signal })
    ;(v === big ? reader : v).addEventListener('keydown', keyPage, { signal })
  }
  function applyZoom(next, reset = false) {
    if (pdf) {
      scale = pdf.zoom(next)
      return
    }
    const area = big.querySelector('.viewport')
    if (!area) return
    const keepLeft = area.scrollLeft < 1 && pageInfo().layout === 'sheet',
      keepTop = area.scrollTop < 1 && pageInfo().layout === 'sheet'
    const x = (area.scrollLeft + area.clientWidth / 2) / area.scrollWidth,
      y = (area.scrollTop + area.clientHeight / 2) / area.scrollHeight
    scale = Math.min(4, Math.max(0.5, Math.round(next * 100) / 100))
    const surface = area.firstElementChild
    surface.style.setProperty('--scale', scale)
    if (doc.web) area._layout?.()
    $('actual').textContent = Math.round(scale * 100) + '%'
    $('smaller').disabled = scale <= 0.5
    $('bigger').disabled = scale >= 4
    if (area._go && !doc.continuous) area._go(page)
    else if (!reset) {
      area.scrollTop = keepTop ? 0 : y * area.scrollHeight - area.clientHeight / 2
      area.scrollLeft = keepLeft ? 0 : x * area.scrollWidth - area.clientWidth / 2
    }
    if (!doc.web && pageInfo().layout !== 'sheet') drag(area, pageInfo().layout === 'flow' && scale <= 1)
    area.dispatchEvent(new Event('scroll'))
  }
  function openReader(trigger) {
    inspectProject()
    focusButton = trigger
    $('readingTools').innerHTML = documentActions(doc, true)
    const host = detail.open ? $('projectContent') : stage
    host.append(reader)
    app.inert = true
    scale = 1
    reader.dataset.ext = doc.ext.toLowerCase()
    reader.show()
    alignWorkspace()
    if ((doc.ext.toLowerCase() === 'pdf' && doc.url) || doc.readerUrl) {
      scale = 1
      $('readerName').innerHTML = documentName(doc)
      doc.readerIndex = page
      pdf = mountPdf({
        $,
        doc,
        index: page,
        illustrated: trigger.classList.contains('access-page'),
        update: (next) => {
          if (next !== page) {
            page = next
            syncSources()
            if (doc.continuous) preview.querySelector('.viewport')._go(page)
            else renderViewer(preview)
          }
          doc.readerIndex = next
        },
        fallback() {
          pdf = undefined
          renderViewer(big)
        },
      })
    } else renderViewer(big)
    bench.syncMode()
    motion(
      reader,
      [
        { opacity: 0.35, transform: 'translateY(7px) scale(.99)' },
        { opacity: 1, transform: 'none' },
      ],
      210,
    )
    $('quit').focus({ preventScroll: true })
  }
  $('smaller').onclick = () => applyZoom(scale - 0.25)
  $('bigger').onclick = () => applyZoom(scale + 0.25)
  $('actual').onclick = () => applyZoom(1)
  $('inlineTools').addEventListener('click', (event) => {
    const counter = event.target.closest('.page-position')
    if (!counter) return
    delete doc.readerPage
    openReader(counter)
  }, { signal })
  reader.addEventListener(
    'close',
    () => {
      if (reader.open) return
      app.inert = narrow.matches && !detail.open
      pendingViews.get(big)?.()
      big.replaceChildren()
      pdf?.dispose()
      pdf = undefined
      $('readingTools').replaceChildren()
      if (doc.web && doc.route && preview.querySelector('.viewport')?.dataset.route !== doc.route) {
        renderViewer(preview)
        bench.syncMode()
      }
      preview.querySelector('.viewport')?._go?.(page, true)
      if (reader.contains(document.activeElement) || document.activeElement === document.body) {
        const ref = focusButton?.getClientRects().length ? focusButton : $('expand')
        ref.focus({ preventScroll: true })
      }
    },
    { signal },
  )
  reader.addEventListener(
    'keydown',
    (e) => {
      if (doc.web || e.ctrlKey || e.metaKey || e.target.matches('input')) return
      if (e.key === '+' || e.key === '=') applyZoom(scale + 0.25)
      if (e.key === '-') applyZoom(scale - 0.25)
      if (e.key === '0') applyZoom(1)
    },
    { signal },
  )
  const bench = setupWorkbench({
    root,
    signal,
    $,
    mobile: narrow,
    showPane,
    getProject: () => project,
    locateInTree,
    syncSources,
    say,
    pause: inspectProject,
    showDocument: (item, at) => showDocument(item || doc, item ? at : page),
    current: () => page,
    fileById: (id) => (id ? project.entries.get(id) : doc),
    demoURL: () => demoDestination(website('prototype').href, narrow.matches),
  })
  window.addEventListener(
    'keydown',
    (e) => {
      if (e.key !== 'Escape' || e.defaultPrevented) return
      if (reader.open) reader.close()
      else if (detail.open) detail.close()
    },
    { signal },
  )
  fitTabs()
  setScene(Math.max(0, currentHash()))
  syncTimer()
  if (location.hash === '#examples' || currentHash() >= 0) {
    requestAnimationFrame(() => {
      if (!signal.aborted) ex.scrollIntoView({ block: 'start', behavior: 'instant' })
    })
  }

  return () => {
    pdf?.dispose()
    lifetime.abort()
    for (const cancel of pendingViews.values()) cancel()
    upcoming = null
    clearTimeout(tourTimer)
    zoom.disconnect()
    visibility.disconnect()
    stopMotion()
    tabSize.disconnect()
    stageSize.disconnect()
    threadSize.disconnect()
    viewerSize.disconnect()
  }
}
