export const html = (x) =>
  String(x ?? '').replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  )
export const attrs = (label) => ' aria-label="' + html(label) + '" data-hint="' + html(label) + '"'
// The embedded page is 592px wide on desktop. On a phone the reader can
// expand the miniature workspace to the full screen width.
export const previewSizes = '(max-width: 1000px) 100vw, 640px'
export const previewAttributes = (p) =>
  p.previewSet ? 'sizes="' + previewSizes + '" srcset="' + html(p.previewSet) + '" ' : ''

// A selected page keeps its number in the source document, even when pages are skipped.
export function pageNumber(page) {
  if (page.number) return page.number
  const n = page.label.match(/^Pages? (\d+)/)
  return n ? Number(n[1]) : page.label === 'Q09' ? 2 : 1
}
export function pageCaption(page) {
  return '<span class="preview-caption">Page ' + pageNumber(page) + ' · ' +
    html(page.title || page.label) + '</span>'
}

const icons = {
  left: 'M14.5 5.5 8 12l6.5 6.5',
  right: 'M9.5 5.5 16 12l-6.5 6.5',
  down: 'M5.5 9 12 15.5 18.5 9',
  up: 'M5.5 15 12 8.5 18.5 15',
  x: 'M6 6l12 12M6 18 18 6',
  plus: 'M5 12h14M12 5v14',
  minus: 'M5 12h14',
  search: 'M17 10.5a6.5 6.5 0 1 1-13 0 6.5 6.5 0 0 1 13 0ZM15 15.5l5 5',
  expand: 'M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5',
  insert: 'M18 4v8a3 3 0 0 1-3 3H5m5-5-5 5 5 5',
  arrow: 'M4.5 12h15m-6-6 6 6-6 6',
  send: 'M12 20V4m-7 7 7-7 7 7',
  check: 'M4.7 12.7 9.6 17.4 19.8 6.7',
  padlock:
    'M7 10V7a5 5 0 0 1 10 0v3M5 10h14a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2ZM12 15v2',
  external: 'M6.5 17.5 17 7m-9.5 0H17v9.5',
  download: 'M12 3v12m-5-5 5 5 5-5M4 15v4a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-4',
  folder:
    'M2.5 6a1.5 1.5 0 0 1 1.5-1.5h5l2.3 2.3H20a1.5 1.5 0 0 1 1.5 1.5V18a1.5 1.5 0 0 1-1.5 1.5H4A1.5 1.5 0 0 1 2.5 18Z',
  path: 'M5 5h14v14H5zM2 9V2h7m6 0h7v7m0 6v7h-7M9 22H2v-7',
  magnify: 'M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0Zm-2 5 6 6M6.8 10h6.4M10 6.8v6.4',
}
export const icon = (key) =>
  '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="' + icons[key] + '"/></svg>'
const types = {
  docx: ['#467ed4', 'W'],
  md: ['#5288c3', 'M'],
  pdf: ['#db5268', 'PDF'],
  xlsx: ['#159065', 'X'],
  pptx: ['#da5c2f', 'P'],
  drawio: ['#df8b2f', 'map'],
  html: ['#1a9398', 'web'],
  csv: ['#22835e', 'X'],
  jpeg: ['#71839b', 'pic'],
  svg: ['#71839b', 'pic'],
  js: ['#926020', 'web'],
  css: ['#3258a1', 'web'],
  jpg: ['#71839b', 'pic'],
  png: ['#5992b7', 'pic'],
}
export function fileicon(ext) {
  if (ext.toLowerCase() === 'html')
    return '<svg aria-hidden="true" class="fileicon" viewBox="0 0 24 24" style="color:#127c85"><rect x="2" y="3.5" width="20" height="16" rx="3" fill="currentColor" fill-opacity=".06"/><path d="M2 8.5h20M5.2 6h.1m2.7 0h.1"/><path d="m10 12 10.5 3.6-4.7 1.7-1.7 4.7z" fill="currentColor" stroke="white" stroke-width="1.1"/></svg>'
  const [color, mark] = types[ext.toLowerCase()] || ['#73808c', '']
  let content
  if (mark === 'map')
    content = '<path d="M9 9h4v3H9zM11 12v2M7 16v-2h8v2M5.5 16h3v2.5h-3zM13.5 16h3v2.5h-3z"/>'
  else if (mark === 'web') content = '<path d="m8 11-3 3 3 3m6-6 3 3-3 3m-2-7-2 8"/>'
  else if (mark === 'pic')
    content = '<path d="M4 16l4-4 4 4 2.5-2.5L18 17M15 10a1.2 1.2 0 1 1 0-.01"/>'
  else
    content =
      '<text x="11" y="17.7" fill="currentColor" font-family="Arial,sans-serif" font-weight="bold" font-size="' +
      (mark === 'PDF' ? 7 : 10) +
      '" stroke="none" text-anchor="middle">' +
      mark +
      '</text>'
  return (
    '<svg aria-hidden="true" class="fileicon" viewBox="0 0 22 24" style="color:var(--file-icon-color,' +
    color +
    ')"><path d="M4.6 1.8h8.3l5.7 5.6v13A1.8 1.8 0 0 1 16.8 22H4.6a1.8 1.8 0 0 1-1.8-1.8V3.6a1.8 1.8 0 0 1 1.8-1.8Z" fill="currentColor" fill-opacity=".05"/><path d="M12.9 2v4.2q0 1.2 1.2 1.2h4.1"/>' +
    content +
    '</svg>'
  )
}

export function rich(text) {
  return html(text).replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
}

export function highlight(rect) {
  if (!rect) return ''
  const [x, y, w, h] = rect.map((n) => (n * 100).toFixed(2) + '%')
  return (
    '<span class="highlight" aria-hidden="true" style="left:' +
    x +
    ';top:' +
    y +
    ';width:' +
    w +
    ';height:' +
    h +
    '"></span>'
  )
}

export function documentName(doc) {
  return (
    '<span class="document-name" data-hint="' +
    html(doc.label + '.' + doc.ext) +
    '">' +
    fileicon(doc.ext) +
    '<span>' +
    html(doc.label) +
    '</span><small>.' +
    html(doc.ext) +
    '</small></span>'
  )
}

export function fileName(doc) {
  const suffix = doc.href ? '' : '<small>.' + html(doc.ext) + '</small>'
  return (
    fileicon(doc.ext) +
    '<span class="file-title"><span>' +
    html(doc.label) +
    '</span>' +
    suffix +
    '</span>'
  )
}
