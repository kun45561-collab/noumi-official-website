import { attrs, html } from './workspaceUI'
import { button, glyph, out, library, tabs } from './workbenchUI'

// Examples are authored for the public cases. These are not accounts, connection
// states or logs from a signed-in workspace. Only ProjectHub has a public runtime.
const model = {
  requirements: {
    systems: [
      ['CRM requirements tracker', true],
      ['Interview planner', false],
    ],
    tasks: [
      ['Review open requirements', 'Every Monday at 9:00 AM'],
      ['Flag conflicting interview notes', 'Every Friday at 3:00 PM'],
    ],
    skills: ['define-solution-and-scope-brd', 'customer-background-research', 'drawio-diagramming'],
    connectors: ['Google Drive', 'Gmail'],
    mcp: 'Linear',
  },
  proposals: {
    systems: [
      ['AsterVale proposal review', true],
      ['RFP response tracker', true],
      ['AsterVale CRM Prototype', false],
    ],
    tasks: [
      ['Review proposal exceptions', 'Every weekday at 9:00 AM'],
      ['Check unresolved access questions', 'Every Friday at 1:00 PM'],
    ],
    skills: [
      'template-based-docx-xlsx',
      'define-solution-and-scope-brd',
      'customer-background-research',
    ],
    connectors: ['Google Drive', 'Gmail'],
    mcp: 'GitHub',
  },
  diagrams: {
    systems: [
      ['LangHub CRM Interactive Prototype', true],
      ['Lead routing simulator', false],
    ],
    tasks: [['Check for leads with no follow-up', 'Every weekday at 9:00 AM']],
    skills: ['drawio-diagramming', 'business-process-modeling', 'map-business-process'],
    connectors: ['Google Drive'],
    mcp: 'GitHub',
  },
  slides: {
    systems: [
      ['Pilot review dashboard', true],
      ['AsterVale CRM UAT Issue Tracker', false],
      ['AsterVale CRM Prototype', false],
    ],
    tasks: [
      ['Update the pilot review deck', 'Every Thursday at 3:00 PM'],
      ['Collect reviewer feedback', 'Every Friday at 10:00 AM'],
    ],
    skills: ['customer-solution-ppt', 'data-report-studio', 'drawio-diagramming'],
    connectors: ['Canva', 'Google Drive'],
    mcp: 'Calendly',
  },
  matrix: {
    systems: [
      ['RFP response tracker', true],
      ['AsterVale opportunity dashboard', true],
    ],
    tasks: [
      ['Check gaps in the RFP matrix', 'Every weekday at 8:30 AM'],
      ['Review buyer clarifications', 'Every Wednesday at 2:00 PM'],
    ],
    skills: ['template-based-docx-xlsx', 'define-solution-and-scope-brd'],
    connectors: ['Notion', 'Google Drive'],
    mcp: 'GitHub',
  },
  roi: {
    systems: [
      ['Pilot cost dashboard', true],
      ['AsterVale CRM Win/Loss Review Dashboard', false],
    ],
    tasks: [
      ['Refresh pilot cost estimates', 'Every Monday at 9:00 AM'],
      ['Compare adoption with the ROI model', 'Every Friday at 2:00 PM'],
      ['Send the monthly ROI brief', 'On the 1st of each month'],
    ],
    skills: ['data-report-studio', 'template-based-docx-xlsx'],
    connectors: ['Google Drive', 'Gmail'],
    mcp: 'Firecrawl',
  },
  prototypes: {
    systems: [
      ['ProjectHub Interactive Prototype', true, 'prototype'],
      ['CRM System', false],
    ],
    tasks: [
      ['Flag projects missing an update', 'Every weekday at 9:00 AM'],
      ['Weekly Work Summary', 'Every Friday at 4:00 PM'],
    ],
    skills: ['prototype-system-generator', 'data-report-studio', 'drawio-diagramming'],
    connectors: ['Google Drive', 'Notion'],
    mcp: 'Linear',
  },
}
const skillsURL = 'https://app.noumi.ai/spaces/@me/training?type=skills'
const connectorsURL = 'https://app.noumi.ai/spaces/@me/training?type=connectors'
export const skillsFor = (key) => model[key].skills
export function connectorsFor(key) {
  const { connectors, mcp } = model[key]
  return [...connectors.map((name) => ({ name, context: '' })), { name: mcp, context: 'MCP' }]
}

function switches(title, active) {
  return `<button type="button" role="switch" class="item-toggle" ${attrs(title)} aria-checked="${active}" data-on="${active}"></button>`
}
function lightSystems(data, demoURL) {
  return `<div class="find light-search">${glyph('search')}<input type="search" placeholder="Search light systems" aria-label="Search light systems" autocomplete="off"></div>
    <div class="work-tools light-filter">${['All', 'Active', 'Off'].map((n, i) => button('status', n, null, n, 'data-state="' + n + '" aria-pressed="' + (i === 0) + '"')).join('')}<span></span>
     ${button('sort-list', 'Sort Light Systems', 'sort', 'Sort', 'aria-pressed="false"')}</div>
    <div class="objects scroller">
    ${data.systems
      .map(
        ([
          name,
          on,
          link,
        ]) => `<article data-name="${html(name)}" data-state="${on ? 'Active' : 'Off'}">
     <div class="object-top"><span class="status-dot"></span><span class="object-name">${html(name)}</span></div>
     <div class="object-base">${link ? `<a href="${html(demoURL)}" class="w-action public-site" target="_blank" rel="noopener noreferrer" ${attrs('Open ' + name + ' in a new tab')}>Open site</a>` : out('Open ' + name, 'external', 'Open in app')}${switches(name, on)}</div>
    </article>`,
      )
      .join('')}
    <p class="empty" hidden>No matching light systems.</p></div>`
}
function tasks(data) {
  return `<div class="work-tools">${out('New scheduled task', 'external', 'Add in Noumi')}${button('sort-list', 'Sort tasks', 'sort', 'Sort', 'aria-pressed="false"')}<span></span></div>
    <div class="objects scroller">${data.tasks
      .map(
        ([name, when]) => `<article data-name="${html(name)}">
     <div class="object-top"><span class="object-name">${html(name)}</span></div>
     <div class="object-base scheduled">${glyph('task')}<span>${html(when)}</span>${switches(name, true)}</div>
    </article>`,
      )
      .join('')}</div>`
}
function capabilities(data) {
  function group(type, items, link, key) {
    return `<section data-type="${type}" class="cap-group">
    <h3>${type} · ${items.length}</h3>${items.map((name) => `<article class="cap-row">${out(name, key, name, link, 'object-name')}</article>`).join('')}</section>`
  }
  return `<div class="work-tools">${out('Add Capability', 'external', 'Add in Noumi', library)}${button('filter-caps', 'Filter capabilities by type', 'filter', 'Filter', 'aria-expanded="false"')}</div>
  <div class="cap-options" hidden>${['All', 'Skills', 'Connectors'].map((type, i) => button('cap-group', type, null, type, 'aria-pressed="' + (i === 0) + '"')).join('')}</div>
  <div class="objects scroller">${group('Skills', data.skills, skillsURL, 'skill')}${group('Connectors', [...data.connectors, data.mcp], connectorsURL, 'connector')}</div>`
}

export function setupPanels(root, signal, demoURL) {
  const container = root.querySelector('#files')
  const buttons = [...container.querySelectorAll('[data-area]')]
  const title = container.querySelector('#areaTitle')
  const extra = container.querySelector('#workExtras')
  let key
  function show(id, focus = false) {
    for (const b of buttons) {
      const mode = b.dataset.area
      const selected = mode === id
      b.tabIndex = selected ? 0 : -1
      b.setAttribute('aria-selected', String(selected))
      if (mode === id && mode !== 'file' && !container.querySelector('#panel-' + id)) {
        const pane = document.createElement('div')
        pane.id = 'panel-' + id
        pane.className = 'artifact-panel'
        pane.setAttribute('role', 'tabpanel')
        pane.setAttribute('aria-labelledby', 'area-' + id)
        const data = model[key]
        pane.innerHTML =
          id === 'light'
            ? lightSystems(data, demoURL())
            : id === 'task'
              ? tasks(data)
              : capabilities(data)
        extra.appendChild(pane)
      }
      const pane = container.querySelector('#panel-' + mode)
      if (pane) pane.hidden = !selected
      if (selected && focus) b.focus({ preventScroll: true })
    }
    title.textContent = tabs[id]
    container.dataset.area = id
  }
  const nav = container.querySelector('.work-tabs')
  nav.addEventListener(
    'click',
    (e) => {
      const b = e.target.closest('[data-area]')
      if (b?.role === 'tab' || b?.getAttribute('role') === 'tab') show(b.dataset.area)
    },
    { signal },
  )
  nav.addEventListener(
    'keydown',
    (e) => {
      const i = buttons.indexOf(e.target)
      if (i < 0) return
      const k = { ArrowLeft: (i + 3) % 4, ArrowRight: (i + 1) % 4, Home: 0, End: 3 }[e.key]
      if (k === undefined) return
      e.preventDefault()
      show(buttons[k].dataset.area, true)
    },
    { signal },
  )
  function filter(pane) {
    const text = pane.querySelector('input').value.trim().toLowerCase()
    const state = pane.querySelector('[data-state][aria-pressed="true"]').dataset.state
    for (const row of pane.querySelectorAll('article'))
      row.hidden = !(
        row.dataset.name.toLowerCase().includes(text) &&
        (state === 'All' || state === row.dataset.state)
      )
    pane.querySelector('.empty').hidden = !!pane.querySelector('article:not([hidden])')
  }
  extra.addEventListener('input', (e) => filter(e.target.closest('.artifact-panel')), { signal })
  extra.addEventListener(
    'click',
    (e) => {
      const toggle = e.target.closest('.item-toggle')
      if (toggle) {
        const on = toggle.dataset.on !== 'true'
        toggle.dataset.on = String(on)
        toggle.setAttribute('aria-checked', String(on))
        const row = toggle.closest('article')
        row.dataset.state = on ? 'Active' : 'Off'
        if (row.closest('#panel-light')) filter(row.closest('#panel-light'))
        return
      }
      const btn = e.target.closest('[data-local]')
      if (!btn) return
      const pane = btn.closest('.artifact-panel'),
        command = btn.dataset.local
      if (command === 'sort-list') {
        const list = pane.querySelector('.objects')
        const sorted = btn.getAttribute('aria-pressed') !== 'true'
        const ordered = [...list.querySelectorAll('article')].sort(
          (a, b) => a.dataset.name.localeCompare(b.dataset.name) * (sorted ? 1 : -1),
        )
        for (const el of ordered) list.insertBefore(el, list.querySelector('p'))
        btn.setAttribute('aria-pressed', String(sorted))
        btn.dataset.hint = sorted ? 'Sort Z to A' : 'Sort A to Z'
      } else if (command === 'filter-caps') {
        const options = pane.querySelector('.cap-options')
        options.hidden = !options.hidden
        btn.setAttribute('aria-expanded', String(!options.hidden))
      } else {
        for (const b of pane.querySelectorAll('[data-local="' + command + '"]'))
          b.setAttribute('aria-pressed', String(b === btn))
        if (command === 'status') filter(pane)
        if (command === 'cap-group') {
          for (const group of pane.querySelectorAll('[data-type]'))
            group.hidden = btn.textContent !== 'All' && group.dataset.type !== btn.textContent
        }
      }
    },
    { signal },
  )
  return {
    show,
    reset(id) {
      key = id
      extra.replaceChildren()
      show('file')
    },
  }
}
