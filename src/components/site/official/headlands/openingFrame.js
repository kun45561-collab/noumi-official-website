import {
  workspaceHead,
  artifactsHeader,
  paneHeader,
  documentActions,
  fileTools,
  glyph,
  composer,
  conversation,
} from './workbenchUI'
import { deliverableIcon } from './deliverableIcons'
import { renderFiles, sourceChips, visibleFiles, workspaceFiles } from './fileTree'
import { html, documentName, pageNumber, pageCaption, previewAttributes } from './workspaceUI'
import catalog from './sourceCatalog.json'

// The static first paint shares its files and counts with the interactive tree.
export function openingFrame(markup, stories) {
  const first = stories[0]
  const workspace = workspaceFiles(first.key)
  const project = visibleFiles(workspace.project)
  const library = visibleFiles(workspace.library)
  const doc = { ...workspace.result, ...catalog[workspace.result.id] }
  const entry = doc.pages[doc.active || 0]
  const number = pageNumber(entry)
  const tabs = stories
    .map(
      (item, i) =>
        '<button id="tab-' +
        item.key +
        '" type="button" role="tab" aria-controls="workspace" disabled aria-selected="' +
        (i === 0) +
        '" tabindex="-1" data-id="' +
        i +
        '" aria-label="' +
        html(item.title) +
        '">' +
        deliverableIcon(item.key) +
        '<span class="tab-text short-name">' +
        html(item.label) +
        '</span></button>',
    )
    .join('')

  const folders = renderFiles(project.items, workspace.result.id, {}, false, false)
  const page =
    '<div class="viewport"><div class="surface document-stack"><a class="paper" href="' +
    html(doc.url) + '#page=' + number + '" aria-label="Open original page ' + number + '"><img width="17" height="22" decoding="async" ' + previewAttributes(entry) + 'src="' +
    html(entry.image) + '" alt="' + html(entry.caption) + '"></a>' + pageCaption(entry) + '</div></div>'
  return markup
    .replace('{{workHead}}', () => workspaceHead(first))
    .replace('{{artifactHeader}}', artifactsHeader)
    .replace('{{paneHeader}}', () => paneHeader(workspace.result))
    .replace('{{docTools}}', () => documentActions(doc))
    .replace('{{projectIcon}}', () => glyph('project'))
    .replace('{{libraryIcon}}', () => glyph('library'))
    .replace('{{shareIcon}}', () => glyph('share'))
    .replace('{{exit}}', () => glyph('exit'))
    .replace('{{fileTools}}', fileTools)
    .replace('{{composer}}', () => composer('{{productEntry}}', first.prompt))
    .replace('{{tabs}}', () => tabs)
    .replace('{{projectCount}}', String(project.count))
    .replace('{{libraryCount}}', String(library.count))
    .replace('{{folders}}', () => folders)
    .replace('{{document}}', () => documentName(workspace.result))
    .replace('{{page}}', () => page)
    .replace('{{answer}}', () => conversation(first, sourceChips(workspace, false)))
    .replace('{{prompt}}', () => html(first.prompt))
}
