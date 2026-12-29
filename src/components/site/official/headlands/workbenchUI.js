import { modelPicker } from './modelPicker'
import glyphs from './productGlyphs.json'
import { html, attrs, fileicon, icon, rich, pageNumber } from './workspaceUI'

// Project-scoped IDs, workspace subscriptions and private install links never leave the product.
export const home = 'https://app.noumi.ai/spaces/@me/home'
export const library = 'https://app.noumi.ai/spaces/@me/training/library'
export const tabs = {
  file: 'File',
  light: 'Light System',
  task: 'Scheduled Task',
  caps: 'Capability',
}
export const glyph = (key) => glyphs[key] || icon(key)
export const out = (label, key, text = '', href = home, cls = '') =>
  `<a class="w-action ${cls}" href="${html(href)}" target="_blank" rel="noopener noreferrer"${attrs(label)}>${key ? glyph(key) : ''}${html(text)}</a>`
export const button = (id, name, key, text = '', extra = '') =>
  `<button type="button" class="w-action" data-local="${id}"${attrs(name)} ${extra}>${key ? glyph(key) : ''}${html(text)}</button>`

export function artifactsHeader() {
  return `<div class="files-head">
    <h2>Artifacts <span>/ <span id="areaTitle">File</span></span></h2>
    ${button('collapse-files', 'Collapse Workspace', 'fold', '', 'aria-controls="files" aria-expanded="true"')}
  </div>
  <div class="work-tabs" role="tablist" aria-label="Artifacts">
    ${Object.entries(tabs)
      .map(
        ([key, label]) =>
          `<button type="button" id="area-${key}" role="tab" aria-label="${label}" data-hint="${label}" aria-controls="panel-${key}" aria-selected="${key === 'file'}" data-area="${key}" tabindex="${key === 'file' ? 0 : -1}">${glyph(key)}</button>`,
      )
      .join('')}
  </div>`
}

export function fileTools() {
  return `<div class="work-tools file-tools">
    ${out('Add files', 'add', 'Add', '{{productEntry}}')}
    ${out('AI organize', 'organize', 'AI organize', '{{productEntry}}')}
    ${out('Sort', 'sort', 'Sort', '{{productEntry}}')}
    ${out('Select files', 'select', 'Select', '{{productEntry}}')}
  </div>`
}

export function rowActions() {
  return `<span class="row-tools">${button('mention-file', 'Reference in chat', 'at')}</span>`
}

// Demo timestamps are local to the example, not the browser's clock.
const messageDate = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  timeZone: 'UTC',
})

function messageTiming({ sentAt, answeredAt }) {
  const start = new Date(sentAt + 'Z')
  const minutes = (Date.parse(answeredAt + 'Z') - start.getTime()) / 60000
  const sent = `<time datetime="${html(sentAt)}">${messageDate.format(start)} ${html(sentAt.slice(11))}</time>`
  const runtime = minutes > 0
    ? `<time class="reply-duration" datetime="PT${minutes}M">${glyph('status')}Completed in ${minutes} min</time>`
    : ''
  return { sent, runtime }
}

function replyText({ reply, reference }) {
  if (!reference) return rich(reply)
  const { text, file, page } = reference
  const at = reply.indexOf(text)
  if (at < 0) return rich(reply)
  return (
    rich(reply.slice(0, at)) +
    '<button type="button" class="reply-source" data-source="' + html(file) +
    '" data-source-page="' + html(page) + '">' + html(text) + '</button>' +
    rich(reply.slice(at + text.length))
  )
}

export function conversation(story, sources) {
  const steps = story.steps.map((step) => `<li>${html(step)}</li>`).join('')
  const { sent, runtime } = messageTiming(story)
  return `<div class="question"><div class="bubble">${html(story.ask)}</div>
    <div class="question-tools">${button('copy-question', 'Copy question', 'copy')}${sent}</div></div>
    <div class="reply">${runtime}<p><strong class="conclusion">${html(story.conclusion)}</strong>${'\n'}${replyText(story)}</p></div>
    <div class="response-meta">
      <details class="process">
        <summary>Steps &amp; sources${icon('down')}</summary>
        <ol>${steps}</ol>
        ${sources}
      </details>
      <div class="message-tools">${button('copy-answer', 'Copy answer', 'copy')}</div>
    </div>`
}

export function composer(entry, prompt) {
  return `<p class="encryption-note">${icon('padlock')}Files and messages are encrypted.</p>
  <div class="composer">
   <button type="button" id="toBottom" class="w-action" hidden data-hint="Back to bottom" aria-label="Back to bottom">${glyph('down')}</button>
   <div class="project-entry" id="examplePrompt" role="textbox" contenteditable="plaintext-only" aria-label="Edit your message" aria-multiline="true" aria-placeholder="Ask about this project" aria-autocomplete="list" aria-controls="referenceResults">${html(prompt)}</div>
   <section id="quickReferences" aria-label="Quick references" hidden>
     <h3>${glyph('at')}Quick references</h3>
     <div class="reference-tabs" role="group" aria-label="Reference type">
       ${['Files', 'Skills', 'Connectors'].map((group, index) => `<button type="button" data-group="${index}" aria-pressed="${index === 1}">${group}</button>`).join('')}
     </div>
     <div id="referenceResults" role="listbox" class="scroller" aria-label="Suggestions"></div>
     <footer><span><kbd>↑</kbd><kbd>↓</kbd> Navigate</span><span><kbd>↵</kbd> Select</span><span><kbd>Esc</kbd> Close</span></footer>
   </section>
   <div class="composer-tools">
    ${button('references', 'Quick references', 'at', '', 'aria-expanded="false" aria-controls="quickReferences"')}
    ${modelPicker()}
    <a class="w-action send" href="${entry}" target="_blank" rel="noopener noreferrer" data-analytics-cta-id="home_example_try_free" data-analytics-event="official_cta_clicked" data-analytics-placement="hero" data-analytics-target-path="/auth" aria-label="Send message" data-hint="Send message">${glyph('send')}</a>
   </div>
  </div>`
}

export function documentActions(doc, reader = false) {
  const ext = doc.ext.toLowerCase()
  let actions = ''
  if (doc.pageCount && !reader) {
    const excerpt = doc.pages.length < doc.pageCount
    const hint = excerpt ? 'Open all ' + doc.pageCount + ' pages' : 'Expand document'
    actions += '<button type="button" class="page-position" data-hint="' + hint + '">' +
      (excerpt ? '<span>Preview · </span>' : '') +
      '<span class="page-value">Page ' + pageNumber(doc.pages[doc.active || 0]) +
      ' of ' + doc.pageCount + '</span></button><i></i>'
  }
  if (doc.pages?.[0].layout === 'slide')
    actions += `<div class="deck-controls">
    ${button('prev-slide', 'Previous slide', 'up')}<span></span>${button('next-slide', 'Next slide', 'down')}
  </div>`
  if (doc.web) {
    actions += `<div class="modes" role="group" aria-label="HTML view">
    <button type="button" data-mode="preview" aria-pressed="true">Preview</button>
    <button type="button" data-mode="source" aria-pressed="false">Source</button></div>`
  }
  actions += button('reference-active', 'Reference in chat', 'at')
  if (doc.isOutput)
    actions += button(
      'history',
      'History versions',
      'history',
      '',
      'aria-haspopup="dialog" aria-expanded="false"',
    )
  if (doc.url) {
    const file = doc.web ? doc.label + '.html' : doc.file
    actions += `<a class="w-action" href="${html(doc.url)}" download="${html(file)}" ${attrs('Download')}>${glyph('download')}</a>`
  }
  if (reader) actions += button('share', 'Copy case link', 'share')
  if (ext === 'pdf' && !reader)
    actions +=
      '<i></i>' +
      button('smaller', 'Zoom out PDF', 'minus') +
      button('bigger', 'Zoom in PDF', 'plus')
  return `<div class="doc-tools" role="group" aria-label="File actions" data-bar="${reader ? 'reading' : 'inline'}">${actions}</div>`
}
export function versionContent(story, doc) {
  const name = html(doc.label + '.' + doc.ext)
  const stamp = story.answeredAt
  const date = new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'UTC',
  }).format(new Date(stamp + 'Z'))
  return `<div class="version-heading">
    <h3 id="versionTitle">History versions for ${name}</h3>
    ${button('close-history', 'Close history versions', 'close')}
    </div>
    <p>1 history version</p>
    <div class="version-entry">
      <span>Latest</span><time datetime="${html(stamp)}">${html(date)}</time>
      <strong>Created file</strong>
      <p>${html(story.topic)} · ${name}</p>
      <button type="button" data-local="original">View original conversation ${glyph('external')}</button>
    </div>`
}
export function docTab(doc, selected = true, shortName = '') {
  const name = html(doc.label + '.' + doc.ext)
  const compact = shortName ? `<span class="doc-short">${html(shortName)}</span>` : ''
  const tag = selected ? 'span' : 'button'
  return `<${tag} ${selected ? '' : 'type="button" '}class="doc-tab-name" data-hint="${name}"${selected ? '' : ` aria-label="${name}"`}>${fileicon(doc.ext)}${compact}<span>${html(doc.label)}</span><small>.${html(doc.ext)}</small></${tag}>${button('close-tab', 'Close ' + doc.label + '.' + doc.ext, 'close')}`
}
export function paneHeader(doc) {
  return `<div class="artifact-title">
    <div class="doc-tabs" id="docTab"><div class="doc-tab is-active">${docTab(doc)}</div></div>
    <button id="expand" class="w-action" type="button" data-hint="Expand preview" aria-label="Expand preview" aria-haspopup="dialog">${glyph('zoom')}</button>
    ${button('fold-preview', 'Collapse file preview', 'split')}
    ${button('close-preview', 'Close preview', 'close')}
  </div>`
}

export const projectName = 'My Project'

export function workName(story) {
  return `<b>${projectName}</b><span>/</span><span>${html(story.topic)}</span>`
}

export function workspaceHead(story) {
  return `<header class="work-head">
    <div>
    <span id="workName">${workName(story)}</span></div>
    <div class="topic-picker">
      ${button('topics', 'Switch Topic', 'switch', 'Switch Topic', 'aria-expanded="false" aria-controls="topicList"')}
      <div id="topicList" hidden></div>
    </div>
    ${button('share', 'Copy case link', 'share', 'Share')}
  </header>
  <div id="collapsedRail" hidden>
    ${button('expand-files', 'Expand Workspace', 'unfold', 'Artifacts', 'aria-controls="files"')}
    ${button('expand-preview', 'Show file preview', 'unsplit', 'Preview', 'hidden aria-controls="middle"')}
  </div>`
}
