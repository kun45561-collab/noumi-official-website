import { setupHints, setupHtmlViews } from './previewControls'
import { setupControls } from './workspaceControls'
import { setupPanels } from './artifactPanels'
import { docTab, documentActions, rowActions, workName } from './workbenchUI'
import { html } from './workspaceUI'

export function setupWorkbench({
  root,
  signal,
  $,
  demoURL,
  showDocument,
  showPane,
  getProject,
  locateInTree,
  syncSources,
  say,
  current,
  fileById,
  mobile,
  pause,
}) {
  const app = $('workspace'),
    tree = $('folders'),
    strip = $('docTab'),
    files = $('files')
  const panels = setupPanels(root, signal, demoURL)
  const action = (id) => app.querySelector('[data-local="' + id + '"]')
  const controls = setupControls({
    root,
    $,
    signal,
    action,
    fileById,
    getProject,
    showDocument,
    showPane,
    say,
    pause,
  })
  const htmlViews = setupHtmlViews({ root, $, signal, fileById })
  const dismissHint = setupHints(root, $('nameHint'), signal)
  const open = new Map()
  const rail = $('collapsedRail')
  const previewButton = action('expand-preview')
  let active
  let viewOrder = 0
  // A collapsed pane stays mounted. Use a single restore button for each pane,
  // moving Preview into the rail only while Artifacts is also collapsed.
  function fold(id, collapsed, focus = false) {
    if ($('projectView').open) {
      if (collapsed) showPane(id === 'files' ? 'middle' : 'agent', true)
      return
    }
    app.classList.toggle('hide-' + id, collapsed)
    $(id).inert = collapsed
    const hiddenFiles = app.classList.contains('hide-files')
    const hiddenPreview = app.classList.contains('hide-middle')
    rail.hidden = !hiddenFiles
    previewButton.hidden = !hiddenPreview || !active
    if (hiddenFiles) rail.append(previewButton)
    else files.prepend(previewButton)
    previewButton.lastChild.textContent = hiddenFiles ? 'Preview' : 'Show file preview'
    if (id === 'files') action('collapse-files').setAttribute('aria-expanded', String(!collapsed))
    if (focus) {
      const target =
        id === 'files'
          ? action(collapsed ? 'expand-files' : 'collapse-files')
          : collapsed
            ? previewButton
            : $('expand')
      target.focus({ preventScroll: true })
    }
  }
  function restorePreview() {
    if (!active || !app.classList.contains('hide-middle')) return false
    fold('middle', false, true)
    return true
  }
  function renderStrip() {
    strip.innerHTML = [...open.values()]
      .map(({ item }) => {
        const selected = item === active
        const shortName = getProject().sources.find((source) => source.id === item.id)?.label
        const tab = docTab(item, selected, shortName)
        return `<div data-open-doc="${html(item.id)}" class="doc-tab ${selected ? 'is-active' : ''}">${tab}</div>`
      })
      .join('')
    const chosen = strip.querySelector('.is-active')
    if (chosen) {
      const left = chosen.offsetLeft
      if (left < strip.scrollLeft) strip.scrollLeft = left
      else if (left + chosen.offsetWidth > strip.scrollLeft + strip.clientWidth)
        strip.scrollLeft = left + chosen.offsetWidth - strip.clientWidth
    }
  }
  function remember() {
    if (active && open.has(active.id)) open.get(active.id).at = current()
  }
  function reopen(id) {
    const entry = open.get(id)
    if (!entry) return
    showDocument(entry.item, entry.item.route ? undefined : entry.at)
    if ($('projectView').open) showPane('middle')
  }
  function show(item) {
    htmlViews.reset()
    active = item
    open.set(item.id, { item, at: current(), viewed: ++viewOrder })
    fold('middle', false)
    renderStrip()
    $('inlineTools').innerHTML = documentActions(item)
    $('middle').dataset.ext = item.ext.toLowerCase()
    $('preview').style.removeProperty('--inline-zoom')
  }
  function closePreview() {
    // Closing removes tabs. Leave the file that was closed visible and
    // keyboard-accessible, even after a search or a switch to another shelf.
    const last = active
    if (!last) return
    locateInTree(last)
    active = null
    open.clear()
    strip.replaceChildren()
    const row = tree.querySelector('[aria-current=true]')
    row?.setAttribute('aria-current', 'false')
    syncSources()
    if ($('projectView').open) {
      showPane('files', true)
      return
    }
    fold('middle', true)
    if (row) {
      const scroller = files.querySelector('.files-scroll')
      scroller.scrollTop +=
        row.getBoundingClientRect().top -
        scroller.getBoundingClientRect().top -
        scroller.clientHeight / 2
      row.focus({ preventScroll: true })
    }
  }
  function reset(story, fromTimer) {
    dismissHint()
    open.clear()
    active = null
    panels.reset(story.key)
    controls.reset(story, fromTimer)
    $('workName').innerHTML = workName(story)
    fold('middle', false)
    fold('files', false)
  }
  function rows(shelf) {
    files.dataset.shelf = shelf
    for (const row of tree.querySelectorAll('button.file')) {
      const bar = document.createElement('div')
      bar.className = 'tree-line'
      row.before(bar)
      bar.append(row)
      bar.insertAdjacentHTML('beforeend', rowActions())
    }
  }
  app.addEventListener(
    'click',
    (event) => {
      const b = event.target.closest('button')
      if (!b) return
      const cmd = b.dataset.local
      const id = b.closest('[data-open-doc]')?.dataset.openDoc
      if (b.classList.contains('doc-tab-name')) return reopen(id)
      switch (cmd) {
        case 'collapse-files':
          fold('files', true, true)
          break
        case 'expand-files':
          fold('files', false, true)
          break
        case 'fold-preview':
          fold('middle', true, true)
          break
        case 'expand-preview':
          restorePreview()
          break
        case 'close-preview':
          closePreview()
          break
        case 'close-tab': {
          const wasActive = active?.id === id
          open.delete(id)
          if (!open.size) closePreview()
          else if (wasActive) {
            // Preserve the tab order, but return to the file the visitor just left.
            const last = [...open.values()].reduce((a, b) => (a.viewed > b.viewed ? a : b))
            reopen(last.item.id)
          } else renderStrip()
          if (open.size && !event.detail) {
            const close = strip.querySelector('.is-active .w-action')
            const next = close?.offsetWidth ? close : $('expand')
            next.focus({ preventScroll: true })
          }
          break
        }
        case 'smaller':
        case 'bigger': {
          const surface = $('preview')
          const area = surface.querySelector('.viewport')
          const width = area.scrollWidth, height = area.scrollHeight
          const x = area.scrollLeft,
            y = area.scrollTop + area.clientHeight / 2
          const value = Number(surface.style.getPropertyValue('--inline-zoom')) || 1
          const next = Math.min(2.5, Math.max(0.75, value + (cmd === 'smaller' ? -0.25 : 0.25)))
          surface.style.setProperty('--inline-zoom', String(next))
          area.scrollTop = (y * area.scrollHeight) / height - area.clientHeight / 2
          area.scrollLeft = (x * area.scrollWidth) / width
          action('smaller').disabled = next <= 0.75
          action('bigger').disabled = next >= 2.5
          say('Preview zoom ' + Math.round(next * 100) + '%')
          break
        }
      }
    },
    { signal },
  )
  mobile.addEventListener(
    'change',
    () => {
      fold('files', false)
      if (!active) showDocument(null)
      fold('middle', false)
    },
    { signal },
  )
  return {
    reset,
    show,
    rows,
    restorePreview,
    syncMode: htmlViews.syncMode,
    isOpen: () => Boolean(active),
    position: (item) => (item.route ? undefined : open.get(item.id)?.at),
    remember,
    revealFileTab() {
      panels.show('file')
      fold('files', false)
    },
  }
}
