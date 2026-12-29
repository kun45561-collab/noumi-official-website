import defaults from '../../../../../public/assets/home/headlands/models.json'
import { homeModelEndpoint, modelOptions } from '../../../../lib/site/home-model-options'
import { html, icon } from './workspaceUI'

const marks = {
  claude: 'claude.svg',
  gemini: 'gemini-s.webp',
  gpt: 'gpt.svg',
  deepseek: 'deepseek.svg',
}
const directory = '/assets/home/headlands/'
export { modelOptions }

function label({ name, provider }) {
  return `<img src="${directory + marks[provider]}" alt="" width="15" height="15"><span>${html(name)}</span>`
}
export function modelPicker() {
  const first = modelOptions(defaults)[0]
  return `<button type="button" id="modelChoice" class="model" aria-label="Choose model, ${html(first.name)}" aria-haspopup="listbox" aria-controls="modelOptions" aria-expanded="false">${label(first)}${icon('down')}</button>
    <div id="modelOptions" role="listbox" aria-label="Choose model" class="scroller" hidden></div>`
}

export function setupModelPicker({ $, signal }, show) {
  const button = $('modelChoice')
  const menu = $('modelOptions')
  let options = modelOptions(defaults)
  let selected = 0

  function render() {
    const current = options[selected]
    button.innerHTML = label(current) + icon('down')
    button.setAttribute('aria-label', 'Choose model, ' + current.name)
    menu.innerHTML = options
      .map(
        (entry, i) =>
          `<button role="option" type="button" tabindex="-1" data-provider="${entry.provider}" aria-selected="${i === selected}">${label(entry)}${i === selected ? icon('check') : ''}</button>`,
      )
      .join('')
  }
  render()

  // Reload on opening the picker and on returning to this tab. A failed read
  // leaves the current list in place. Preserve the selected provider and slot.
  let request = 0
  async function refresh() {
    const id = ++request
    try {
      const response = await fetch(homeModelEndpoint, { cache: 'no-store', signal })
      if (!response.ok) return
      const next = modelOptions((await response.json()).models)
      if (
        signal.aborted ||
        id !== request ||
        !next ||
        next.every((m, i) => m.name === options[i].name)
      )
        return
      const index = Array.from(menu.children).indexOf(document.activeElement)
      options = next
      render()
      if (index >= 0) focus(index)
    } catch {
      // The checked-in names are also available in offline previews.
    }
  }
  refresh()
  document.addEventListener(
    'visibilitychange',
    () => {
      if (!document.hidden) refresh()
    },
    { signal },
  )

  function focus(at) {
    const row = menu.children[(at + options.length) % options.length]
    row.focus({ preventScroll: true })
    if (row.offsetTop < menu.scrollTop) menu.scrollTop = row.offsetTop
    else if (row.offsetTop + row.offsetHeight > menu.scrollTop + menu.clientHeight)
      menu.scrollTop = row.offsetTop + row.offsetHeight - menu.clientHeight
  }
  function open() {
    refresh()
    const parent = $('agent').getBoundingClientRect()
    const composer = button.closest('.composer').getBoundingClientRect()
    const scale = parent.height / $('agent').offsetHeight
    menu.style.maxHeight = Math.max(68, (composer.top - parent.top) / scale - 16) + 'px'
    show(button)
    focus(selected)
  }
  button.addEventListener('click', () => (menu.hidden ? open() : show()), { signal })
  button.addEventListener(
    'keydown',
    (e) => {
      if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return
      e.preventDefault()
      open()
    },
    { signal },
  )
  menu.addEventListener(
    'click',
    (e) => {
      const row = e.target.closest('[role=option]')
      if (!row) return
      selected = Array.from(menu.children).indexOf(row)
      render()
      show()
      button.focus({ preventScroll: true })
    },
    { signal },
  )
  menu.addEventListener(
    'keydown',
    (e) => {
      const at = Array.from(menu.children).indexOf(e.target)
      const next = { ArrowDown: at + 1, ArrowUp: at - 1, Home: 0, End: options.length - 1 }[e.key]
      if (next === undefined) return
      e.preventDefault()
      e.stopPropagation()
      focus(next)
    },
    { signal },
  )
}
