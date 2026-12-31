import { useId, useLayoutEffect, useRef, useState, type CSSProperties } from 'react'
import { initializeCaseLayout } from '@/components/site/official/use-cases/controller'
import { reviewFileLabel } from '@/lib/site/usecase-review-labels'
import { FileIcon } from './FileIcon'
import type { WorkspaceOutput } from './workspace-data'
import '@/components/site/official/use-cases/gallery.css'

function Arrow({ direction }: { direction: 'previous' | 'next' }) {
  return (
    <svg aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.6" viewBox="0 0 24 24">
      <path d={direction === 'previous' ? 'm14 6-6 6 6 6' : 'm10 6 6 6-6 6'} />
    </svg>
  )
}

export function CaseArtifactRail({ files }: { files: WorkspaceOutput[] }) {
  const root = useRef<HTMLDivElement>(null)
  const choices = useRef<HTMLDivElement>(null)
  const choicesId = useId()
  const [navigation, setNavigation] = useState({ previous: false, next: false })
  const previewable = files.filter(({ previews }) => previews.length > 0)
  const first = previewable[0]?.previews

  useLayoutEffect(() => {
    if (!root.current) return
    const outputs = files
      .filter(({ previews }) => previews.length > 0)
      .map((file) => ({
        path: file.filename,
        title: file.filename,
        shortTitle: reviewFileLabel(file.filename),
        previewOnly: file.kind === 'preview',
        download: file.url,
        downloadable: file.kind === 'download',
        preview_pages: file.previews,
      }))
    if (outputs.length)
      return initializeCaseLayout(root.current, { outputs, useProvidedPreviewSources: true })
  }, [files])

  useLayoutEffect(() => {
    const rail = choices.current
    if (!rail || files.length < 2) return

    const updateNavigation = () => {
      const previous = rail.scrollLeft > 1
      const next = rail.scrollWidth - rail.scrollLeft - rail.clientWidth > 1
      setNavigation((current) =>
        current.previous === previous && current.next === next ? current : { previous, next },
      )
    }

    const observer = new ResizeObserver(updateNavigation)
    observer.observe(rail)
    for (const card of rail.children) observer.observe(card)
    rail.addEventListener('scroll', updateNavigation, { passive: true })
    updateNavigation()
    return () => {
      observer.disconnect()
      rail.removeEventListener('scroll', updateNavigation)
    }
  }, [files])

  if (!files.length) return null

  function scrollChoices(direction: 'previous' | 'next') {
    const rail = choices.current
    if (!rail || !navigation[direction]) return

    rail.scrollBy({
      left: (direction === 'next' ? 1 : -1) * rail.clientWidth,
      behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
    })
  }

  return (
    <div ref={root} className="draft-outputs selector">
      <div className="output-strip">
        <div
          className="output-choices"
          ref={choices}
          id={choicesId}
          role="group"
          aria-label="Deliverables"
        >
          {files.map((file) => {
            const index = previewable.indexOf(file)
            const download = file.kind === 'download'
            const previewOnly = file.kind === 'preview'
            const action = (download ? 'Download ' : 'Open ') + file.filename
            const actionIcon = (
              <svg
                aria-hidden="true"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.7"
                viewBox="0 0 24 24"
              >
                <path
                  d={download ? 'M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5' : 'M5 19 19 5M8 5h11v11'}
                />
              </svg>
            )
            const label = (
              <>
                <FileIcon name={file.filename} format={file.format} className="file-icon" />
                <span>
                  <strong>{file.label}</strong>
                  {file.caption && (
                    <small title={file.caption}>
                      <span>{file.caption}</span>
                    </small>
                  )}
                </span>
              </>
            )

            return (
              <div
                className="output-card"
                key={file.url}
                data-preview-only={previewOnly ? '' : undefined}
                data-output-filename={file.filename}
              >
                {index >= 0 ? (
                  <button
                    type="button"
                    className="output-file"
                    data-choose={index}
                    aria-pressed={index === 0}
                    title={file.filename}
                  >
                    {label}
                  </button>
                ) : (
                  <a
                    className="output-file"
                    href={file.url}
                    download={download || undefined}
                    aria-label={action}
                    title={action}
                  >
                    {label}
                    <span className="output-download" aria-hidden="true">
                      {actionIcon}
                    </span>
                  </a>
                )}
                {index >= 0 && !previewOnly && (
                  <a
                    className="output-download"
                    href={file.url}
                    download={download || undefined}
                    aria-label={action}
                    title={action}
                  >
                    {actionIcon}
                  </a>
                )}
              </div>
            )
          })}
        </div>
        {(navigation.previous || navigation.next) && (
          <div className="output-navigation" role="group" aria-label="Browse deliverables">
            {(['previous', 'next'] as const).map((direction) => (
              <button
                key={direction}
                type="button"
                aria-controls={choicesId}
                aria-label={
                  direction === 'previous' ? 'Previous deliverables' : 'Next deliverables'
                }
                aria-disabled={!navigation[direction]}
                onClick={() => scrollChoices(direction)}
              >
                <Arrow direction={direction} />
              </button>
            ))}
          </div>
        )}
      </div>
      {first && (
        <>
          <div className="preview-carousel">
            <div
              className={first.length === 1 ? 'preview-rail single-image' : 'preview-rail'}
              id="se-preview-rail"
              role="region"
              tabIndex={0}
              aria-label="Output page previews"
            >
              {first.map((page) => (
                <figure className="preview-page" key={page.src}>
                  <a
                    className="page-image"
                    href={page.full_src ?? page.src}
                    target="_blank"
                    rel="noreferrer"
                    style={
                      {
                        '--page-ratio':
                          page.width && page.height ? page.width / page.height : 1.414,
                      } as CSSProperties
                    }
                  >
                    <img
                      src={page.src}
                      alt={'PAGE ' + page.page + ' · ' + page.caption}
                      width={page.width}
                      height={page.height}
                      loading="lazy"
                      decoding="async"
                    />
                  </a>
                  <figcaption className="page-caption">
                    <span>PAGE {page.page} · </span>
                    <strong>{page.caption}</strong>
                  </figcaption>
                </figure>
              ))}
            </div>
            <button
              type="button"
              id="se-rail-previous"
              className="rail-arrow rail-previous"
              aria-label="Previous preview page"
              hidden={first.length === 1}
              disabled
            >
              <Arrow direction="previous" />
            </button>
            <button
              type="button"
              id="se-rail-next"
              className="rail-arrow rail-next"
              aria-label="Next preview page"
              hidden={first.length === 1}
            >
              <Arrow direction="next" />
            </button>
          </div>
          <dialog id="se-preview-dialog" aria-labelledby="se-modal-title">
            <div className="modal-head">
              <div className="modal-heading">
                <strong id="se-modal-title">Preview</strong>
                <span id="se-modal-caption" />
              </div>
              <div className="modal-controls">
                <button id="se-modal-previous" type="button" aria-label="Previous enlarged page">
                  <Arrow direction="previous" />
                </button>
                <button id="se-modal-next" type="button" aria-label="Next enlarged page">
                  <Arrow direction="next" />
                </button>
                <button id="se-close-preview" type="button" aria-label="Close preview">
                  ×
                </button>
              </div>
            </div>
            <div className="modal-body">
              <img id="se-modal-image" alt="" />
            </div>
            <a
              id="se-modal-original"
              hidden={previewable[0].kind === 'preview'}
              download={previewable[0].kind === 'download' || undefined}
            >
              {previewable[0].kind === 'download' ? 'Download original file' : 'Open original file'}
            </a>
          </dialog>
        </>
      )}
    </div>
  )
}
