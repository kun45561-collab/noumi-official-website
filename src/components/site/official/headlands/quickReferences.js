import { fileicon, html } from './workspaceUI'
import { glyph } from './workbenchUI'
import { connectorsFor, skillsFor } from './artifactPanels'

const descriptions = {
  'drawio-diagramming': 'Create editable diagrams in draw.io.',
  'business-process-modeling': 'Model handoffs, decisions and exceptions.',
  'map-business-process': 'Map a workflow from project notes.',
  'customer-background-research': 'Research a customer and their industry.',
  'define-solution-and-scope-brd': 'Define the scope and write business requirements.',
  'template-based-docx-xlsx': 'Fill in a Word or Excel template.',
  'customer-solution-ppt': 'Build a presentation for a customer meeting.',
  'data-report-studio': 'Turn project data into a visual report.',
  'prototype-system-generator': 'Build an interactive prototype from requirements.',
}

function fileEntry(file) {
  return {
    name: file.label + '.' + file.ext,
    icon: fileicon(file.ext),
    context: file.shelf === 'library' ? 'Library' : 'Workspace',
    search: file.file,
  }
}

// The browser owns text editing. Keep the @ query in its own Range so choosing
// a result only replaces that query, even in the middle of a draft.
export function setupReferences({ $, signal, action, getProject, fileById, showPane, say }) {
  const editor = $('examplePrompt')
  const trigger = action('references')
  const popup = $('quickReferences')
  const results = $('referenceResults')
  const groups = [...popup.querySelectorAll('[data-group]')]
  const drafts = new Map()
  let key, query, group, index, matches, inserted
  const focus = () => editor.focus({ preventScroll: true })
  function caret(range) {
    const selection = window.getSelection()
    selection.removeAllRanges()
    selection.addRange(range)
  }
  function end() {
    const range = document.createRange()
    range.selectNodeContents(editor)
    range.collapse(false)
    return range
  }
  function activeRange() {
    const sel = window.getSelection()
    if (!sel.rangeCount || !editor.contains(sel.anchorNode) || !editor.contains(sel.focusNode))
      return end()
    const range = sel.getRangeAt(0).cloneRange()
    range.collapse(false)
    return range
  }
  function close(cancel = false) {
    if (popup.hidden) return
    popup.hidden = true
    trigger.setAttribute('aria-expanded', 'false')
    editor.removeAttribute('aria-activedescendant')
    // Do not delete a query the visitor typed. Only undo the button's own @.
    if (inserted?.isConnected && inserted.data.trim() === '@' && query?.toString() === '@') {
      const range = document.createRange()
      range.setStartBefore(inserted)
      range.collapse(true)
      inserted.remove()
      if (cancel) caret(range)
    }
    query = inserted = null
    if (cancel) focus()
  }
  function pick(item, range = query) {
    if (!item || !range) return
    const token = document.createElement('span')
    token.className = 'mention'
    token.contentEditable = 'false'
    token.innerHTML = item.icon + '<span>@' + html(item.name) + '</span>'
    range.deleteContents()
    const fragment = document.createDocumentFragment()
    const before = end()
    before.setStart(editor, 0)
    before.setEnd(range.startContainer, range.startOffset)
    if (/\S$/.test(before.toString())) fragment.append(' ')
    const space = document.createTextNode(' ')
    fragment.append(token, space)
    range.insertNode(fragment)
    inserted = null
    close()
    if ($('projectView').open) showPane('agent')
    focus()
    range.setStart(space, 1)
    range.collapse(true)
    caret(range)
    editor.scrollTop = Math.max(
      0,
      token.offsetTop - editor.offsetTop - editor.clientHeight + token.offsetHeight + 4,
    )
    say('Referenced ' + item.name)
  }
  function highlight(next, scroll = false) {
    if (!matches.length) {
      editor.removeAttribute('aria-activedescendant')
      return
    }
    index = (next + matches.length) % matches.length
    for (const el of results.querySelectorAll('[data-option]')) {
      el.setAttribute('aria-selected', String(Number(el.dataset.option) === index))
    }
    const row = results.querySelector('[aria-selected=true]')
    editor.setAttribute('aria-activedescendant', row.id)
    if (scroll) {
      const y = row.offsetTop
      if (y < results.scrollTop) results.scrollTop = y
      else if (y + row.offsetHeight > results.scrollTop + results.clientHeight)
        results.scrollTop = y + row.offsetHeight - results.clientHeight
    }
  }
  function items(type) {
    if (type === 0) {
      const active = fileById()
      return [...getProject().entries.values()]
        .filter((file) => !file.href && !file.archived)
        .sort((a, b) => Number(b === active) - Number(a === active))
        .map(fileEntry)
    }
    if (type === 1)
      return skillsFor(key).map((name) => ({
        name,
        icon: glyph('skill'),
        description: descriptions[name],
        context: 'Official',
      }))
    return connectorsFor(key).map(({ name, context }) => ({
      name,
      context,
      search: context,
      icon: glyph('connector'),
    }))
  }
  function render(requested) {
    const term = query.toString().slice(1).toLowerCase()
    const filter = (item) =>
      [item.name, item.search].some((value) => value?.toLowerCase().includes(term))
    group = requested ?? group
    matches = items(group).filter(filter)
    // Typing @Notion or @MCP should work without first switching out of Skills.
    // A click on a specific group still respects the visitor's choice.
    if (term && !matches.length && requested === undefined) {
      for (let i = 0; i < groups.length; i++) {
        if (i === group) continue
        const found = items(i).filter(filter)
        if (!found.length) continue
        group = i
        matches = found
        break
      }
    }
    groups.forEach((button, i) => button.setAttribute('aria-pressed', String(group === i)))
    const empty = 'No matching ' + groups[group].textContent.toLowerCase() + '.'
    results.innerHTML = matches.length
      ? (group === 2
          ? ''
          : `<div class="reference-heading" role="presentation">${groups[group].textContent}</div>`) +
        matches
          .map(
            (
              item,
              i,
            ) => `<button type="button" role="option" tabindex="-1" data-option="${i}" id="quick-option-${i}">
        ${item.icon}<span class="reference-item"><span><strong>${html(item.name)}</strong>${item.context ? '<small>' + html(item.context) + '</small>' : ''}</span>
        ${item.description ? `<span>${html(item.description)}</span>` : ''}</span></button>`,
          )
          .join('')
      : `<p role="status">${empty}</p>`
    results.scrollTop = 0
    highlight(0)
  }
  const fit = () => {
    if (popup.hidden) return
    const top = trigger.closest('.composer').getBoundingClientRect().top
    const available = top - Math.max(0, $('agent').getBoundingClientRect().top) - 16
    popup.style.setProperty('--room', Math.max(0, Math.floor(available)) + 'px')
    popup.classList.toggle('compact', available < 216)
  }
  const observer = new ResizeObserver(fit)
  observer.observe($('agent'))
  observer.observe(trigger.closest('.composer'))
  signal.addEventListener('abort', () => observer.disconnect(), { once: true })
  function update() {
    const sel = window.getSelection()
    const node = sel.focusNode
    if (!sel.isCollapsed || node?.nodeType !== Node.TEXT_NODE || !editor.contains(node))
      return close()
    const term = node.data.slice(0, sel.focusOffset).match(/(?:^|[\s(])(@[^@\s]*)$/u)?.[1]
    if (!term) return close()
    query = document.createRange()
    query.setStart(node, sel.focusOffset - term.length)
    query.setEnd(node, sel.focusOffset)
    if (popup.hidden) {
      popup.hidden = false
      trigger.setAttribute('aria-expanded', 'true')
      group = 1
      fit()
    }
    render()
  }
  trigger.addEventListener('mousedown', (event) => event.preventDefault(), { signal })
  trigger.addEventListener(
    'click',
    () => {
      if (!popup.hidden) return close(true)
      const range = activeRange()
      focus()
      const before = document.createRange()
      before.selectNodeContents(editor)
      before.setEnd(range.startContainer, range.startOffset)
      inserted = document.createTextNode(/\S$/.test(before.toString()) ? ' @' : '@')
      range.insertNode(inserted)
      range.setStart(inserted, inserted.length)
      range.collapse(true)
      caret(range)
      editor.scrollTop = editor.scrollHeight
      update()
    },
    { signal },
  )
  editor.addEventListener(
    'input',
    (event) => {
      if (!event.isComposing) update()
    },
    { signal },
  )
  editor.addEventListener('compositionend', update, { signal })
  editor.addEventListener(
    'click',
    () => {
      if (!popup.hidden) update()
    },
    { signal },
  )
  editor.addEventListener(
    'keydown',
    (e) => {
      if (e.isComposing) return
      if (!popup.hidden) {
        if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
          e.preventDefault()
          highlight(index + (e.key === 'ArrowDown' ? 1 : -1), true)
          return
        }
        if (e.key === 'Enter') {
          e.preventDefault()
          pick(matches[index])
          return
        }
        if (['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) close()
      }
      // Make a reference one deletion, including its spacer.
      if (e.key === 'Backspace') {
        const sel = window.getSelection()
        if (!sel.isCollapsed) return
        const node = sel.focusNode
        if (
          node?.nodeType === Node.TEXT_NODE &&
          sel.focusOffset === 1 &&
          node.data[0] === ' ' &&
          node.previousSibling?.classList?.contains('mention')
        ) {
          e.preventDefault()
          node.previousSibling.remove()
          node.deleteData(0, 1)
          sel.collapse(node, 0)
          close()
        }
      }
    },
    { signal },
  )
  popup.addEventListener(
    'mousedown',
    (e) => {
      if (e.target.closest('button')) e.preventDefault()
    },
    { signal },
  )
  popup.addEventListener(
    'pointermove',
    (e) => {
      const item = e.target.closest('[data-option]')
      if (item && e.pointerType === 'mouse' && Number(item.dataset.option) !== index)
        highlight(Number(item.dataset.option))
    },
    { signal },
  )
  popup.addEventListener(
    'click',
    (e) => {
      const item = e.target.closest('button')
      if (!item) return
      if (item.hasAttribute('data-group')) {
        render(Number(item.dataset.group))
        focus()
        const range = query.cloneRange()
        range.collapse(false)
        caret(range)
      } else pick(matches[Number(item.dataset.option)])
    },
    { signal },
  )
  function outside(e) {
    if (
      !popup.hidden &&
      !popup.contains(e.target) &&
      !trigger.contains(e.target) &&
      !editor.contains(e.target)
    )
      close()
  }
  for (const name of ['pointerdown', 'focusin'])
    document.addEventListener(name, outside, { capture: true, signal })
  document.addEventListener(
    'keydown',
    (e) => {
      if (e.key === 'Escape' && !popup.hidden) {
        e.preventDefault()
        e.stopPropagation()
        close(true)
      }
    },
    { signal, capture: true },
  )
  return {
    close,
    reference(file) {
      close()
      pick(fileEntry(file), end())
    },
    prompt(text) {
      close()
      const references = [...editor.querySelectorAll('.mention')].flatMap((token) => [token, ' '])
      editor.replaceChildren(...references, text)
      focus()
      caret(end())
      editor.scrollTop = editor.scrollHeight
    },
    reset(next) {
      close()
      if (key) drafts.set(key, [...editor.childNodes])
      key = next.key
      editor.replaceChildren(...(drafts.get(key) ?? [next.prompt]))
      editor.scrollTop = 0
    },
  }
}
