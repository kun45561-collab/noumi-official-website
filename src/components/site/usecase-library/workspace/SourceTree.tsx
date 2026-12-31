import {
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type MouseEvent,
} from 'react'
import { FileIcon, fileIcons } from './FileIcon'
import { reviewFileLabel } from '@/lib/site/usecase-review-labels'
import type { FileLocation, FileNode, WorkspaceExample } from './workspace-data'

function FolderIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor">
      <path d="M3 8.4a2.6 2.6 0 0 1 2.6-2.6h3.1c.66 0 1.3.26 1.77.73l.9.9c.24.24.57.37.9.37h6.1A2.6 2.6 0 0 1 21 10.4v6.3a2.6 2.6 0 0 1-2.6 2.6H5.6A2.6 2.6 0 0 1 3 16.7z" />
      <path
        d="M5.4 10.2h13.2A1.4 1.4 0 0 1 20 11.6v.5H4v-.5a1.4 1.4 0 0 1 1.4-1.4z"
        fill="#fff"
        opacity=".5"
      />
    </svg>
  )
}

function Paperclip() {
  return (
    <svg aria-hidden="true" width="13" height="13" viewBox="0 0 16 16" fill="none">
      <path
        d="m10.6 5.2-4.3 4.3a1 1 0 0 0 1.4 1.4l5-5a2.35 2.35 0 0 0-3.3-3.3L3.9 8.1a3.15 3.15 0 0 0 4.5 4.4l4.6-4.6"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
    </svg>
  )
}

// A tree link opens the full gallery, with the first page as the no-script fallback.
function openTreePreview(event: MouseEvent<HTMLAnchorElement>, filename: string) {
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
  const link = event.currentTarget
  const root = link.closest('.case-workspace')
  const dialog = root?.querySelector('dialog')
  if (!root || !dialog) return
  const card = Array.from(root.querySelectorAll<HTMLElement>('[data-output-filename]')).find(
    (item) => item.dataset.outputFilename === filename,
  )
  const choice = card?.querySelector<HTMLButtonElement>('[data-choose]')
  if (!choice) return
  choice.click()
  const page = root.querySelector<HTMLButtonElement>('.preview-rail .page-image')
  if (!page) return
  page.click()
  if (!dialog.open) return
  event.preventDefault()
  dialog.addEventListener('close', () => link.focus({ preventScroll: true }), { once: true })
}

function fileLabel(name: string) {
  return name
    .replace(/^(AsterVale_|LangHub-CRM-)/, '')
    .replace('_Case01_Initial', ' (initial)')
    .replaceAll('_', ' ')
    .replaceAll(/(?<=[a-z])-(?=[A-Z])/g, ' ')
}

const scopes: FileLocation[] = ['mine', 'shared']
function countFiles(nodes: FileNode[], names?: Set<string>): number {
  return nodes.reduce((count, node) => {
    if (typeof node === 'string') return count + Number(!names || names.has(node))
    return count + countFiles(node.children, names)
  }, 0)
}

function filterTree(nodes: FileNode[], query: string): FileNode[] {
  return nodes.flatMap((node): FileNode[] => {
    const name = typeof node === 'string' ? node : node.name
    if (
      name.toLowerCase().replaceAll('_', ' ').includes(query) ||
      fileLabel(name).toLowerCase().includes(query) ||
      reviewFileLabel(name)?.toLowerCase().includes(query)
    )
      return [node]
    if (typeof node === 'string') return []
    const children = filterTree(node.children, query)
    return children.length ? [{ ...node, children }] : []
  })
}

type Props = {
  scope: FileLocation
  onScopeChange: (scope: FileLocation) => void
  playing: boolean
  showSelection: boolean
  tree: WorkspaceExample['tree']
  outputs: WorkspaceExample['outputs']
  sources: string[]
  attachments: string[]
}

export function SourceTree({
  scope,
  onScopeChange,
  playing,
  showSelection,
  tree,
  outputs,
  sources,
  attachments,
}: Props) {
  const [query, setQuery] = useState('')
  const [folderState, setFolderState] = useState<Record<string, boolean>>({})
  const listingId = useId()
  const treeScroll = useRef<HTMLDivElement>(null)
  const treePane = useRef<HTMLDivElement>(null)
  const [expandedScope, setExpandedScope] = useState<FileLocation | null>(null)
  const [overflowing, setOverflowing] = useState(false)
  const term = playing ? '' : query.trim().toLowerCase().replaceAll('_', ' ')
  const visible = term ? filterTree(tree[scope], term) : tree[scope]
  const usedFiles = new Set(sources)
  const attachedFiles = new Set(attachments)
  const selectedFiles = new Set([...sources, ...attachments])
  const expanded = !playing && !term && expandedScope === scope
  const outputFiles = new Map(outputs.map((file) => [file.filename, file]))
  const deliverableNames = new Set(outputFiles.keys())
  const usedCount = countFiles(tree[scope], usedFiles)
  const attachedCount = countFiles(tree[scope], attachedFiles)

  useLayoutEffect(() => {
    if (playing) return
    const scroll = treeScroll.current
    const pane = treePane.current
    if (!scroll || !pane) return
    const measure = () => setOverflowing(scroll.scrollHeight > scroll.clientHeight + 1)
    const observer = new ResizeObserver(measure)
    observer.observe(scroll)
    observer.observe(pane)
    measure()
    return () => observer.disconnect()
  }, [playing, scope, term])

  function rows(nodes: FileNode[], depth = 0, parent: string = scope) {
    return (
      <ul>
        {nodes.map((node) => {
          if (typeof node !== 'string') {
            const path = parent + '/' + node.name
            const selectedCount = countFiles(node.children, selectedFiles)
            const defaultOpen = selectedCount > 0 || countFiles(node.children, deliverableNames) > 0
            const open =
              Boolean(term) || (playing ? defaultOpen : (folderState[path] ?? defaultOpen))
            return (
              <li key={node.name}>
                <button
                  type="button"
                  className="case-workspace-tree-row case-workspace-folder"
                  data-workspace-row
                  title={node.name.replaceAll('_', ' ')}
                  style={{ '--indent': depth } as CSSProperties}
                  aria-expanded={open}
                  aria-disabled={playing || Boolean(term)}
                  onClick={() =>
                    !playing &&
                    !term &&
                    setFolderState((previous) => ({ ...previous, [path]: !open }))
                  }
                >
                  <svg
                    aria-hidden="true"
                    className="case-workspace-tree-chevron"
                    viewBox="0 0 16 16"
                    fill="none"
                  >
                    <path
                      d="m6 4 4 4-4 4"
                      stroke="currentColor"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                  <span className="case-workspace-tree-icon">
                    <FolderIcon />
                  </span>
                  <span className="case-workspace-tree-name">{node.name.replaceAll('_', ' ')}</span>
                  {!open && !playing && selectedCount > 0 && (
                    <span className="case-workspace-folder-count">{selectedCount} selected</span>
                  )}
                </button>
                {open && rows(node.children, depth + 1, path)}
              </li>
            )
          }
          const file = outputFiles.get(node)
          const shortName = reviewFileLabel(node)
          const label = shortName ?? fileLabel(node)
          const used = usedFiles.has(node)
          const attached = attachedFiles.has(node)
          const state = used ? 'Used in this example' : attached ? 'Attached to the message' : ''
          return (
            <li
              key={node}
              className="case-workspace-tree-row case-workspace-file"
              data-workspace-row
              data-workspace-source={used ? node : undefined}
              data-workspace-short-name={shortName ? '' : undefined}
              data-workspace-used={showSelection && used ? '' : undefined}
              data-workspace-attached={showSelection && attached ? '' : undefined}
              title={state && showSelection ? node + ' · ' + state : node}
              style={{ '--indent': depth } as CSSProperties}
            >
              <FileIcon name={node} format={file?.format} className="case-workspace-tree-icon" />
              {file ? (
                <a
                  className="case-workspace-tree-name"
                  href={file.url}
                  onClick={
                    file.kind === 'preview' ? (event) => openTreePreview(event, node) : undefined
                  }
                  download={file.kind === 'download' || undefined}
                  aria-label={file.kind === 'preview' ? 'Open preview of ' + node : node}
                  target={file.kind === 'preview' ? '_blank' : undefined}
                  rel={file.kind === 'preview' ? 'noreferrer' : undefined}
                >
                  {label}
                </a>
              ) : (
                <span className="case-workspace-tree-name">{label}</span>
              )}
              {used && (
                <span className="case-workspace-check" aria-hidden="true">
                  ✓
                </span>
              )}
              {showSelection && attached && (
                <span className="case-workspace-clip">
                  <Paperclip />
                </span>
              )}
              {showSelection && state && (
                <span className="case-workspace-visually-hidden">, {state}</span>
              )}
            </li>
          )
        })}
      </ul>
    )
  }

  return (
    <aside className="case-workspace-workspace" aria-label="Workspace artifacts">
      <div className="case-workspace-workspace-head">
        <h2>
          Artifacts<span> / Files</span>
        </h2>
        {showSelection && (usedCount > 0 || attachedCount > 0) && (
          <div className="case-workspace-file-status">
            {usedCount > 0 && (
              <span className="case-workspace-used-count">
                <span aria-hidden="true">✓ </span>
                {usedCount} used
              </span>
            )}
            {attachedCount > 0 && (
              <span className="case-workspace-attached-count">
                <Paperclip />
                {attachedCount} attached
              </span>
            )}
          </div>
        )}
      </div>
      <label className="case-workspace-tree-search">
        <img src={fileIcons + '/search.svg'} alt="" width="15" height="15" />
        <input
          aria-label="Search files or folders"
          placeholder="Search file or folder"
          type="search"
          value={playing ? '' : query}
          disabled={playing}
          onChange={(event) => setQuery(event.target.value)}
        />
      </label>
      <div className="case-workspace-ws-seg" role="group" aria-label="File locations">
        {scopes.map((place) => {
          const name = place === 'mine' ? 'Project' : 'Library'
          const count = countFiles(tree[place])
          const hasUsed = countFiles(tree[place], usedFiles) > 0
          return (
            <button
              type="button"
              key={place}
              aria-pressed={scope === place}
              aria-controls={listingId}
              aria-disabled={playing}
              onClick={() => !playing && onScopeChange(place)}
            >
              {showSelection && hasUsed ? (
                <span className="case-workspace-scope-check" aria-hidden="true">
                  ✓
                </span>
              ) : (
                <FolderIcon />
              )}
              {name}
              <span>{count}</span>
              {showSelection && hasUsed && (
                <span className="case-workspace-visually-hidden">
                  , contains files used in this example
                </span>
              )}
            </button>
          )
        })}
      </div>
      <div
        className="case-workspace-tree"
        ref={treeScroll}
        data-expanded={expanded ? '' : undefined}
        id={listingId}
        key={scope + term}
        role="region"
        aria-label="Files and folders"
        tabIndex={playing ? -1 : 0}
        data-workspace-tree-scroll
      >
        <div className="case-workspace-tree-pane" ref={treePane}>
          {visible.length ? (
            rows(visible)
          ) : (
            <p className="case-workspace-no-files">
              {term ? 'No matching files or folders.' : 'No files in this location.'}
            </p>
          )}
        </div>
        {playing && <div data-workspace-scan className="case-workspace-scan" aria-hidden="true" />}
      </div>
      {!playing && !term && (overflowing || expanded) && (
        <button
          type="button"
          className="case-workspace-tree-toggle"
          aria-expanded={expanded}
          aria-controls={listingId}
          onClick={() => setExpandedScope(expanded ? null : scope)}
        >
          {expanded ? 'Collapse file tree' : 'Show full file tree'}
          <svg aria-hidden="true" viewBox="0 0 16 16" fill="none">
            <path
              d="m4 6 4 4 4-4"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>
      )}
    </aside>
  )
}
