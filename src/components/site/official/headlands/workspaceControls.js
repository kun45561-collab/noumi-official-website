import { setupModelPicker } from './modelPicker'
import { html } from './workspaceUI'
import { glyph, versionContent } from './workbenchUI'
import { setupReferences } from './quickReferences'
import stories from './stories.json'

// The LAN preview runs on HTTP, where navigator.clipboard is usually unavailable.
// Keep the fallback selection invisible and restore the visitor's original caret.
async function writeClipboard(text) {
  if (navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text)
      return true
    } catch {
      /* Some embedded previews only allow selection-based copying. */
    }
  }
  const selection = window.getSelection()
  const previous = selection.rangeCount ? selection.getRangeAt(0).cloneRange() : null
  const focus = document.activeElement
  const temp = document.createElement('span')
  temp.textContent = text
  temp.style.cssText = 'position:fixed;top:0;left:-10000px;white-space:pre;user-select:text'
  document.body.append(temp)
  try {
    const range = document.createRange()
    range.selectNodeContents(temp)
    selection.removeAllRanges()
    selection.addRange(range)
    return document.execCommand('copy')
  } catch {
    return false
  } finally {
    temp.remove()
    selection.removeAllRanges()
    if (previous) selection.addRange(previous)
    if (document.activeElement !== focus) focus?.focus({ preventScroll: true })
  }
}

export function setupControls(options) {
  const { root, $, signal, action, fileById, say, pause } = options
  const references = setupReferences(options)
  const models = $('models')
  const modelTip = $('modelTip')
  const topics = $('topicList')
  const switcher = action('topics')
  let story
  const viewer = $('reader')
  const detail = $('projectView')
  const versions = document.createElement('aside')
  versions.id = 'versionPanel'
  versions.setAttribute('role', 'dialog')
  versions.setAttribute('aria-labelledby', 'versionTitle')
  versions.className = 'scroller'
  let historyTrigger
  function closeVersions(restore = false) {
    if (!historyTrigger) return
    const trigger = historyTrigger
    historyTrigger = null
    versions.remove()
    trigger.setAttribute('aria-expanded', 'false')
    trigger.removeAttribute('aria-controls')
    if (restore) trigger.focus({ preventScroll: true })
  }
  function openVersions(trigger) {
    if (historyTrigger) return closeVersions(true)
    pause()
    historyTrigger = trigger
    versions.innerHTML = versionContent(story, fileById())
    const host = viewer.open ? viewer : $('workspace')
    host.append(versions)
    trigger.setAttribute('aria-expanded', 'true')
    trigger.setAttribute('aria-controls', versions.id)
    versions.querySelector('button').focus({ preventScroll: true })
  }
  function originalConversation() {
    closeVersions()
    if (viewer.open) {
      viewer.close()
      $('workspace').inert = false
    }
    if (detail.open) options.showPane('agent')
    $('thread').scrollTop = 0
    const question = $('thread').querySelector('.bubble')
    question.tabIndex = -1
    question.focus({ preventScroll: true })
  }
  for (const dialog of [viewer, detail])
    dialog.addEventListener(
      'close',
      () => {
        if (!dialog.open && dialog.contains(versions)) closeVersions()
      },
      { signal },
    )
  window.addEventListener('resize', () => closeVersions(), { signal })
  const panels = [
    [models, modelTip],
    [switcher, topics],
    [$('modelChoice'), $('modelOptions')],
  ]
  function show(trigger) {
    if (trigger) references.close()
    for (const [button, pane] of panels) {
      pane.hidden = button !== trigger
      button.setAttribute('aria-expanded', String(!pane.hidden))
    }
  }
  setupModelPicker(options, show)
  models.addEventListener(
    'pointerenter',
    (event) => {
      if (event.pointerType === 'mouse') show(models)
    },
    { signal },
  )
  models.parentElement.addEventListener(
    'pointerleave',
    (event) => {
      if (
        event.pointerType === 'mouse' &&
        !modelTip.hidden &&
        !modelTip.contains(document.activeElement)
      )
        show()
    },
    { signal },
  )
  models.addEventListener(
    'focus',
    () => {
      if (models.matches(':focus-visible')) show(models)
    },
    { signal },
  )
  models.addEventListener(
    'click',
    (e) => show(e.pointerType === 'mouse' || modelTip.hidden ? models : null),
    { signal },
  )
  switcher.addEventListener(
    'click',
    (e) => {
      show(topics.hidden ? switcher : null)
      if (!topics.hidden && !e.detail)
        topics.querySelector('[aria-current=true]')?.focus({ preventScroll: true })
    },
    { signal },
  )
  topics.addEventListener(
    'keydown',
    (e) => {
      const items = [...topics.children]
      const index = items.indexOf(e.target)
      if (index < 0) return
      const next = { ArrowDown: index + 1, ArrowUp: index - 1, Home: 0, End: items.length - 1 }[
        e.key
      ]
      if (next === undefined) return
      e.preventDefault()
      items[(next + items.length) % items.length].focus({ preventScroll: true })
    },
    { signal },
  )
  function dismissOutside(e) {
    if (historyTrigger && !versions.contains(e.target) && !historyTrigger.contains(e.target))
      closeVersions()
    if (
      panels.some(
        ([button, pane]) => !pane.hidden && !button.contains(e.target) && !pane.contains(e.target),
      )
    )
      show()
  }
  for (const name of ['pointerdown', 'focusin'])
    document.addEventListener(name, dismissOutside, { signal, capture: true })
  document.addEventListener(
    'keydown',
    (e) => {
      if (e.key !== 'Escape' || e.defaultPrevented) return
      if (historyTrigger) {
        e.preventDefault()
        e.stopPropagation()
        return closeVersions(true)
      }
      const trigger = panels.find(([, pane]) => !pane.hidden)?.[0]
      if (!trigger) return
      e.preventDefault()
      e.stopPropagation()
      if (trigger.parentElement.contains(document.activeElement))
        trigger.focus({ preventScroll: true })
      show()
    },
    { signal, capture: true },
  )
  const feedback = new Map()
  function restore(button) {
    const previous = feedback.get(button)
    if (!previous) return
    clearTimeout(previous.timer)
    button.innerHTML = previous.content
    button.dataset.hint = previous.hint
    button.removeAttribute('data-feedback')
    feedback.delete(button)
  }
  function clear() {
    closeVersions()
    show()
    references.close()
    for (const button of feedback.keys()) restore(button)
  }
  signal.addEventListener('abort', clear, { once: true })
  async function copy(button, what) {
    const link = what === 'share'
    const current = story
    const text = link
      ? location.origin + location.pathname + '#' + current.key
      : $('thread')
          .querySelector(what === 'copy-question' ? '.bubble' : '.reply p')
          .textContent.trim()
    const success = await writeClipboard(text)
    if (signal.aborted || !button.isConnected || current !== story) return
    restore(button)
    const content = button.innerHTML
    const hint = button.dataset.hint
    const status = success ? 'Copied' : 'Copy failed'
    const visible = button.closest('.work-head')
    button.dataset.hint = status
    button.dataset.feedback = success ? 'ok' : 'error'
    button.innerHTML = (success ? glyph('check') : glyph('close')) + (visible ? status : '')
    say(success ? (link ? 'Link copied' : 'Message copied') : status)
    feedback.set(button, { timer: setTimeout(() => restore(button), 1500), content, hint })
  }
  root.addEventListener(
    'click',
    (event) => {
      const b = event.target.closest('button')
      if (!b) return
      if (b.dataset.topic) {
        show()
        const target = $('tab-' + b.dataset.topic)
        if (b.dataset.topic !== story.key) target.click()
        target.focus({ preventScroll: true })
        return
      }
      if (b.dataset.prompt) {
        if (story.previewChoices) {
          const index = story.choices.findIndex(([, prompt]) => prompt === b.dataset.prompt)
          const target = story.answers[index]
          if (target) {
            const item = target.file ? fileById(target.file) : options.getProject().result
            options.showDocument(item, target.page)
            // Show the requested page on phones without opening the keyboard over it.
            if (detail.open) return options.showPane('middle', true)
          }
        }
        return references.prompt(b.dataset.prompt)
      }
      switch (b.dataset.local) {
        case 'history':
          return openVersions(b)
        case 'close-history':
          return closeVersions(true)
        case 'original':
          return originalConversation()
        case 'share':
        case 'copy-question':
        case 'copy-answer':
          pause()
          copy(b, b.dataset.local)
          break
        case 'mention-file':
          references.reference(
            fileById(b.closest('.tree-line').querySelector('[data-file]').dataset.file),
          )
          break
        case 'reference-active':
          if ($('reader').open) {
            $('reader').close()
            $('workspace').inert = false
          }
          references.reference(fileById())
          break
      }
    },
    { signal },
  )
  return {
    reset(next, fromTimer) {
      // Model menus belong to the workspace and stay usable across automatic turns.
      if (!fromTimer || (modelTip.hidden && $('modelOptions').hidden)) clear()
      story = next
      references.reset(next)
      topics.innerHTML = stories
        .map(
          (s) =>
            `<button type="button" data-topic="${s.key}" aria-current="${story === s}">${html(s.topic)} <span>${html(s.label)}</span></button>`,
        )
        .join('')
    },
  }
}
