import files from './cases.json'
import cases from './caseTrees.json'
import archive from './sharedFiles.json'
import { attrs, fileicon, fileName, html, icon } from './workspaceUI'

// Every example browses the same two shelves. A case selects its own excerpts
// and may replace a folder with the working files for its deliverable.
export function workspaceFiles(key) {
  const spec = cases[key]
  const entries = new Map()
  const previews = new Map(spec.previews.map((id) => [files[id].file, id]))
  const variations = archive.variations.filter((change) => change.stages.includes(key))
  function shelfFolders(shelf) {
    return archive[shelf].map((folder) => {
      const change = variations.find((v) => v.shelf === shelf && v.replace === folder.name)
      return change?.folder ?? folder
    })
  }
  function bind(nodes, shelf, path = []) {
    return nodes
      .map((node, i) => {
        if (typeof node !== 'string') {
          const id = (path.at(-1) || shelf) + '-' + i
          // The client proposal and the original bid response live in separate folders.
          const members =
            shelf === 'project' && node.name === spec.additional?.folder
              ? [spec.additional.file, ...node.children]
              : node.children
          const children = bind(members, shelf, [...path, id])
          const featured = children.some((child) => child.featured || child.id === spec.result)
          const available = children.some(
            (child) => child.available || (child.id && !child.children),
          )
          return { id, name: node.name, children, featured, available, initial: featured }
        }
        const base = files[node]
        const file = base?.file ?? node
        const ext = file.split('.').pop()
        const id = previews.get(file)
        if (!id) {
          return { file, ext, label: base?.label ?? file.slice(0, -ext.length - 1), archived: true }
        }
        const item = { ...files[id], id, ext, shelf, path, start: spec.start?.[id] }
        entries.set(id, item)
        return item
      })
      .sort((a, b) => rank(b) - rank(a))
  }
  // Show the current result first, then the files that can be opened.
  function rank(item) {
    if (item.featured || item.id === spec.result) return 2
    return item.children ? Number(item.available) : Number(!item.archived)
  }
  const project = bind(shelfFolders('project'), 'project')
  const library = bind(shelfFolders('library'), 'library')
  // Keep one useful library folder visible without expanding the entire tree.
  let first = library[0]
  while (first?.children && first.available) {
    first.initial = true
    first = first.children[0]
  }
  const result = entries.get(spec.result)
  // Only the generated file has a creation event in this conversation.
  if (result) result.isOutput = true
  // The two featured citations can come from either group. The rest of the
  // project (including the output itself) is not part of the source count.
  const sources = spec.sources.map(([id, label]) => ({ id, label }))
  const groups = [
    { label: 'Direct sources', files: spec.inputs, omitted: spec.outsidePreview?.direct ?? 0 },
    {
      label: 'From linked files',
      files: spec.linked ?? [],
      omitted: spec.outsidePreview?.upstream ?? 0,
    },
  ].filter((g) => g.files.length || g.omitted)
  const sourceCount = groups.reduce((sum, g) => sum + g.files.length + g.omitted, 0)
  return { project, library, result, sources, entries, groups, sourceCount }
}

export function sourceChips(workspace, interactive = true) {
  const { sources, entries, sourceCount } = workspace
  const disabled = interactive ? '' : ' disabled'
  const extra = sourceCount - sources.length
  const chips = sources
    .map(({ id, label }) => {
      const input = entries.get(id)
      return (
        '<button type="button" data-source="' +
        html(id) +
        '" aria-current="false"' +
        attrs('Preview ' + input.label) +
        disabled +
        '>' +
        fileicon(input.ext) +
        '<span>' +
        html(label) +
        '</span></button>'
      )
    })
    .join('')
  // The public example only previews the two named references. Counts are context.
  const count = extra > 0 ? `<span class="source-count">+${extra}</span>` : ''
  return `<div class="source-files" role="group" aria-label="Sources"><span class="source-label">Sources</span>${chips}${count}</div>`
}

function normalize(text) {
  return text
    .toLowerCase()
    .replace(/[_\s-]+/g, ' ')
    .trim()
}

// Filter before counting. Matching a folder keeps the whole visible branch.
export function visibleFiles(nodes, query = '', previewsOnly = false) {
  const needle = normalize(query)
  function filter(branch, all) {
    const items = []
    let count = 0
    for (const node of branch) {
      if (node.children) {
        const visible = filter(node.children, all || normalize(node.name).includes(needle))
        if (visible.count) {
          items.push({ ...node, ...visible })
          count += visible.count
        }
      } else if (
        !(previewsOnly && (node.archived || node.href)) &&
        (all || normalize(node.label + '.' + node.ext + ' ' + node.file).includes(needle))
      ) {
        items.push(node)
        count++
      }
    }
    return { items, count }
  }
  return filter(nodes, !needle)
}

function renderFile(item, active, interactive) {
  if (item.archived)
    return `<span class="file" aria-disabled="true" data-hint="${html(item.label + '.' + item.ext)}">${fileName(item)}</span>`
  const selected = item.id === active
  const start = '<' + (item.href ? 'a' : 'button') + ' class="file" '
  if (item.href) {
    return (
      start +
      'href="' +
      html(item.href) +
      '" target="_blank" rel="noopener noreferrer" ' +
      attrs(
        'Open ' +
          item.file.replace(/\.html$/, '').replaceAll('-', ' ') +
          ' in ProjectHub in a new tab',
      ) +
      '>' +
      fileName(item) +
      icon('external') +
      '</a>'
    )
  }
  if (!interactive && item.url)
    return (
      '<a class="file" aria-current="' +
      selected +
      '" href="' +
      html(item.url) +
      '" download ' +
      attrs('Download ' + item.file) +
      '>' +
      fileName(item) +
      '</a>'
    )
  return (
    start +
    'type="button" data-file="' +
    html(item.id) +
    '" aria-current="' +
    selected +
    '" ' +
    (interactive ? '' : 'disabled ') +
    attrs(item.label + '.' + item.ext) +
    '>' +
    fileName(item) +
    '</button>'
  )
}

// Server markup and the interactive workspace use the same folder order and initial selection.
export function renderFiles(items, active, expanded, search = false, interactive = true) {
  return items
    .map((node) => {
      if (!node.items) return renderFile(node, active, interactive)
      const { id, name, count } = node
      const open = search || (expanded[id] ?? node.initial)
      return (
        '<div class="folder"><button class="folder-head" type="button" data-prefix="' +
        id +
        '" aria-expanded="' +
        open +
        '" aria-controls="group-' +
        id +
        '" data-hint="' +
        html(name) +
        '"' +
        (interactive ? '' : ' disabled') +
        '>' +
        icon('right') +
        icon('folder') +
        '<span>' +
        html(name) +
        '</span><small>' +
        count +
        '</small></button>' +
        '<div class="folder-items" id="group-' +
        id +
        '"' +
        (open ? '' : ' hidden') +
        '>' +
        renderFiles(node.items, active, expanded, search, interactive) +
        '</div></div>'
      )
    })
    .join('')
}
