import { html } from './workspaceUI'

const numeric = /^[−-]?\$?[\d,.]+(?:%| h)?$/
const reference = /^(?:A\d{2}|(?:AV|CAP|Q)-\d+|\d{1,2} [A-Z][a-z]{2})$/

function cell(value, match) {
  const classes = []
  if (numeric.test(value)) classes.push('number')
  if (reference.test(value)) classes.push('key')
  if (value === 'Meets') classes.push('meets')
  if (value === 'Does not meet') classes.push('gap')
  if (/^(Partial|Requires configuration|Partially meets)/.test(value)) classes.push('partial')
  if (match && value.includes(match)) classes.push('matched')
  const text = html(value).replace(/(\/|,(?=[A-Z]))/g, '$1<wbr>')
  return '<td' + (classes.length ? ' class="' + classes.join(' ') + '"' : '') + '>' + text + '</td>'
}

// Keep derived comparisons outside the table so they cannot be mistaken for source rows.
function analysisBlock(analysis) {
  if (!analysis) return ''
  const { title, entries, note, range } = analysis
  const lines = entries.map(([label, basis, result, amount]) => {
    const bar = range
      ? '<span aria-hidden="true"><i style="width:' +
        ((100 * amount) / range).toFixed(2) +
        '%"></i></span>'
      : ''
    return (
      '<li><b>' +
      html(label) +
      '</b>' +
      bar +
      '<span>' +
      html(basis) +
      '</span><strong>' +
      html(result) +
      '</strong></li>'
    )
  })
  return (
    '<section class="worksheet-analysis"><h3>' +
    html(title) +
    '</h3><ul' +
    (range ? ' class="compared"' : '') +
    '>' +
    lines.join('') +
    '</ul><p>' +
    html(note) +
    '</p></section>'
  )
}

// Retain the source coordinates when columns collapse. The surrounding pane
// decides how much space is available for the calculation notes.
function financialStatement(page, expanded) {
  const { title, unit, lead, tables, foot, followup } = page.finance
  const sections = tables.map((table) => {
    const { heads, cols, range, labels, note, emphasis, status } = table
    const last = cols.length - 1
    const cellClass = (index) =>
      note && index === last ? ' class="basis"' : status && index === 1 ? ' class="status"' : ''
    const header = cols.map((col, i) => {
      const label = !expanded && note && i === last ? 'Basis' : heads[i]
      const column = html(page.columns[col - 1])
      return (
        '<th scope="col"' + cellClass(i) + ' title="Column ' + column + '">' +
        '<span class="letter" aria-hidden="true">' + column + '</span>' + html(label) + '</th>'
      )
    })
    const rows = page.data
      .filter(([row]) => !range || (row >= range[0] && row <= range[1]))
      .map((data) => {
        const row = data[0]
        const classes = [
          emphasis.includes(row) && 'key',
          page.totals?.includes(row) && 'total',
          page.finance.highlightRows?.includes(row) && 'highlighted',
        ].filter(Boolean).join(' ')
        const values = cols.slice(1).map((col, i) =>
          '<td' + cellClass(i + 1) + '>' + html(data[col]) + '</td>',
        )
        return (
          '<tr class="' + classes + '"><th scope="row" title="' + html(data[1]) + '">' +
          '<small>' + html(row) + '</small>' + html(labels[row] || data[1]) +
          '</th>' + values.join('') + '</tr>'
        )
      })
    return (
      (table.title ? '<h4>' + html(table.title) + '</h4>' : '') +
      '<table aria-label="' + html(table.title || title) + '"><thead><tr>' + header.join('') +
      '</tr></thead><tbody>' + rows.join('') + '</tbody></table>'
    )
  })
  const tests = followup
    ? '<h4>' + html(followup) + '</h4><table aria-label="' + html(followup) + '"><tbody>' +
      page.analysis.entries.map(([metric, value, method]) =>
        '<tr><th scope="row">' + html(metric) + '</th><td>' + html(value) +
        '</td><td class="method">' + html(method) + '</td></tr>',
      ).join('') + '</tbody></table>'
    : ''
  return (
    '<article class="finance-sheet"><div class="finance-title"><h3>' + html(title) +
    '</h3><span>' + html(unit) + '</span></div><p>' + html(lead) + '</p>' + sections.join('') +
    tests + '<p class="finance-note">' + html(foot || page.analysis.note) + '</p></article>'
  )
}

// Keep source addresses when the small pane prioritizes decision columns.
// The reader always exposes the full table, including evidence and dependencies.
export function spreadsheet(page, expanded) {
  if (page.finance) return financialStatement(page, expanded)
  const visible = page.columns
    .map((key, index) => ({ key, index, width: page.widths[index] }))
    .filter(({ key }) => expanded || !page.compact || page.compact.includes(key))
  const total = visible.reduce((sum, c) => sum + c.width, 0)
  const min = expanded ? Math.round(total * 1.04) : Math.min(590, Math.round(total * 0.96))
  const cols = visible.map(
    ({ width }) => '<col style="width:' + ((100 * width) / (total + 28)).toFixed(3) + '%">',
  )
  const letters = visible.map(({ key }) => '<th scope="col">' + html(key) + '</th>')
  const heads = visible.map(({ index }) => '<th scope="col">' + html(page.heads[index]) + '</th>')
  const rows = page.data.map(([row, ...values]) => {
    const found = page.highlight && values.some((v) => v.includes(page.highlight))
    const section = page.sections?.[row]
    const divider = section
      ? '<tr class="break"><th scope="row">' +
        html(section[0]) +
        '</th><th colspan="' +
        (visible.length - 2) +
        '">' +
        html(section[1]) +
        '</th><th>' +
        html(section[2]) +
        '</th><th>' +
        html(section[3]) +
        '</th></tr>'
      : ''
    const classes = [found && 'found', page.totals?.includes(row) && 'total'].filter(Boolean)
    return (
      divider +
      '<tr class="' +
      classes.join(' ') +
      '"><th scope="row">' +
      html(row) +
      '</th>' +
      visible.map(({ index }) => cell(values[index], page.highlight)).join('') +
      '</tr>'
    )
  })
  return (
    '<table class="worksheet" aria-label="' +
    html(page.title || page.label) +
    '" style="--sheet-min:' +
    min +
    'px">' +
    (page.banner ? '<caption>' + html(page.banner) + '</caption>' : '') +
    '<colgroup><col>' +
    cols.join('') +
    '</colgroup>' +
    '<thead><tr class="letters"><th></th>' +
    letters.join('') +
    '</tr><tr><th>' +
    html(page.headrow) +
    '</th>' +
    heads.join('') +
    '</tr></thead><tbody>' +
    rows.join('') +
    '</tbody></table>' +
    analysisBlock(page.analysis)
  )
}
