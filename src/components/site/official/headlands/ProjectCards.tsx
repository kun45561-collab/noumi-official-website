'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { preload } from 'react-dom'
import Image from 'next/image'
import { HomePreview, previewSet } from '../HomePreview'
import { prepareNear, savingData } from '../homePreviews'
import { DocumentElements, elementCycle } from './DocumentElements'
import { DocumentProcessing } from './DocumentProcessing'
import DocumentWorkbench from './DocumentWorkbench'
import { DriveHistory, DriveLinked, DriveOrganize } from './CloudDriveScenes'

const citations = {
  name: 'citations',
  widths: [768, 1280, 1830],
  sizes: '(max-width: 900px) 90vw, min(49vw, 660px)',
}

function CitationExample() {
  const viewer = useRef<HTMLDialogElement>(null)
  const image = {
    src: '/assets/home/headlands/precise-citations.webp',
    width: 1830,
    height: 1384,
    alt: 'Noumi highlights the source documents, versions and sections for security requirement AV-040 in the AsterVale RFP response.',
  }

  return (
    <>
      <button
        type="button"
        className="citation-preview"
        aria-label="Enlarge the RFP citation example"
        aria-haspopup="dialog"
        onClick={() => viewer.current?.showModal()}
      >
        <HomePreview {...image} {...citations} />
      </button>
      <dialog ref={viewer} className="citation-viewer" aria-label="RFP citation example">
        <form method="dialog">
          <button type="submit">Close</button>
        </form>
        <Image {...image} alt={image.alt} unoptimized />
      </dialog>
    </>
  )
}

const cards = [
  {
    id: 'cloud-drive',
    title: 'A built-in cloud drive for every project.',
    features: [
      [
        'Automatic file organization',
        'Organize files by project, client, document type, and stage of work, from working drafts to final deliverables.',
        DriveOrganize,
      ],
      [
        'Version history and traceability',
        'Compare versions, review changes, and trace any deliverable back to its original sources, revisions, and decisions.',
        DriveHistory,
      ],
      [
        'Updates across related files',
        'Update a requirement, figure, or deadline once. Noumi identifies and updates the affected content across related documents.',
        DriveLinked,
      ],
    ],
  },
  {
    id: 'knowledge-base',
    title: 'A knowledge base that understands your documents.',
    features: [
      [
        'Deep document understanding',
        'Understand multi-sheet spreadsheets, cross-page tables, engineering drawings, flowcharts, architecture diagrams, scanned documents, and mathematical formulas.',
        DocumentWorkbench,
      ],
      [
        'Accurate and fast',
        'Extract headings, tables and formulas in context. Process gigabyte-sized files in parallel and get results in seconds.',
        DocumentProcessing,
      ],
      [
        'Millions of documents, one knowledge base',
        'Bring together your organization’s existing files, historical projects, and institutional knowledge in one place.',
        DocumentElements,
      ],
      [
        'Answers with precise citations',
        'Trace every answer back to the exact document, page, table, or diagram it came from.',
        CitationExample,
      ],
    ],
  },
  {
    id: 'memory',
    title: 'Memory that grows with you.',
    features: [
      [
        'Learns how you work',
        'Remember your preferences, working habits, communication style, and standards for every deliverable.',
      ],
      [
        'Remember your business',
        'Build lasting knowledge of your clients, key contacts, organizational structures, business context, and industry.',
      ],
      [
        'Remembers decisions and their reasoning',
        'Carry past decisions, their rationale, and project history into every new task without having to explain everything again.',
      ],
    ],
  },
] as const

const durations = [9200, 12000, 11100, 12000]

type Illustration = Exclude<(typeof cards)[number], { id: 'memory' }>['features'][number][2]

function prepareIllustration(scene: Illustration | null) {
  if (!scene || savingData()) return
  if ('previews' in scene) {
    for (const url of scene.previews) preload(url, { as: 'image', fetchPriority: 'low' })
  } else if (scene === CitationExample) {
    preload('/assets/home/preview-sizes/citations-768.avif', {
      as: 'image',
      type: 'image/avif',
      imageSrcSet: previewSet(citations.name, citations.widths),
      imageSizes: citations.sizes,
      fetchPriority: 'low',
    })
  }
}

function MemoryDemo({ onInteract }: { onInteract: () => void }) {
  const frame = useRef<HTMLIFrameElement>(null)

  useEffect(() => {
    const target = frame.current
    const sheet = target?.closest<HTMLElement>('.project-stack-card')
    if (!target || !sheet) return
    // Prepare the sandbox before scrolling exposes it, then start its clock
    // once both the draft and the sheet are ready. Never replace an edited draft.
    let ready = false
    const observer = new MutationObserver(start)
    function start() {
      if (ready && sheet?.hasAttribute('data-playing')) {
        observer.disconnect()
        target?.contentWindow?.postMessage('memory:start', '*')
      }
    }
    observer.observe(sheet, { attributes: true, attributeFilter: ['data-playing'] })
    const cancel = prepareNear(target, 1750, () => {
      target.src = '/assets/home/headlands/proposal-memory.html?v=3#standby'
    })
    // Only the actual draft frame can take control of its carousel. Keeping
    // the pause latched on blur protects edits when users scroll away and back.
    const onEditing = (event: MessageEvent) => {
      if (event.source !== target.contentWindow) return
      if (event.data === 'memory:ready' && !ready) {
        ready = true
        start()
      }
      if (event.data === 'memory:interact') onInteract()
      if (event.data?.type === 'memory:height' && Number.isFinite(event.data.height)) {
        const height = Math.max(290, Math.min(640, event.data.height))
        sheet.style.setProperty('--memory-height', height + 'px')
      }
    }
    const onProgressEnd = (event: AnimationEvent) => {
      if (
        event.target instanceof Element &&
        event.target.matches('.project-point-progress') &&
        !sheet.hasAttribute('data-editing')
      ) {
        // The sandbox has an opaque origin. No draft contents leave it.
        target.contentWindow?.postMessage('memory:replay', '*')
      }
    }
    sheet.addEventListener('animationend', onProgressEnd)
    window.addEventListener('message', onEditing)
    return () => {
      cancel?.()
      observer.disconnect()
      sheet.removeEventListener('animationend', onProgressEnd)
      window.removeEventListener('message', onEditing)
    }
  }, [onInteract])

  return (
    <iframe
      className="memory-preview"
      ref={frame}
      title="Project memory demo: suggest reviewers for a meeting recap"
      sandbox="allow-scripts"
    />
  )
}

function ProjectCard({ card }: { card: (typeof cards)[number] }) {
  const sheet = useRef<HTMLElement>(null)
  const [active, setActive] = useState(0)
  const { id, title, features } = card
  const drive = id === 'cloud-drive'
  const memory = id === 'memory'
  const [paused, setPaused] = useState(false)
  const pauseMemory = useCallback(() => setPaused(true), [])
  const Illustration = memory ? null : features[active][2]
  const next = memory ? null : features[(active + 1) % features.length][2]
  useEffect(() => {
    const area = sheet.current
    if (
      !area ||
      paused ||
      savingData() ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    )
      return
    if (next !== DriveHistory && next !== DriveLinked && next !== CitationExample) return
    // Prepare only the next illustration, and only if the visitor stops here.
    let timer = 0
    const observer = new MutationObserver(schedule)
    function schedule() {
      window.clearTimeout(timer)
      if (!area?.hasAttribute('data-playing')) return
      timer = window.setTimeout(() => {
        observer.disconnect()
        prepareIllustration(next)
      }, 1800)
    }
    observer.observe(area, { attributes: true, attributeFilter: ['data-playing'] })
    schedule()
    return () => {
      window.clearTimeout(timer)
      observer.disconnect()
    }
  }, [next, paused])
  const hasIllustrations = memory || Boolean(Illustration)
  const duration =
    (Illustration as { duration?: number } | undefined)?.duration ??
    (Illustration === DocumentElements ? elementCycle : durations[active])
  const progress = {
    style: { animationDuration: duration + 'ms' },
    onAnimationEnd: () => {
      if (paused) return
      setActive((active + 1) % features.length)
    },
  }

  return (
    <section
      ref={sheet}
      className="project-stack-card"
      aria-labelledby={id + '-title'}
      data-drive-paused={drive && paused ? '' : undefined}
      data-editing={memory && paused ? '' : undefined}
    >
      <div className="project-card-content" data-illustrated={hasIllustrations || undefined}>
        <div className="project-card-copy">
          <h3 id={id + '-title'}>{title}</h3>
          {id === 'cloud-drive' && (
            <p className="drive-storage-note">
              5&nbsp;GB&nbsp;on&nbsp;Free · 10&nbsp;GB&nbsp;on&nbsp;Pro ·
              20&nbsp;GB&nbsp;on&nbsp;Max
            </p>
          )}
          <ul className="project-points">
            {features.map(([label, description], index) => {
              const expanded = index === active
              const panel = id + '-detail-' + index
              return (
                <li key={label} data-expanded={expanded}>
                  {expanded && (
                    <span aria-hidden="true" className="project-point-progress" {...progress} />
                  )}
                  <h4>
                    <button
                      type="button"
                      aria-expanded={expanded}
                      aria-controls={panel}
                      onPointerEnter={(event) => {
                        if (!expanded && !memory && event.pointerType === 'mouse')
                          prepareIllustration(features[index][2])
                      }}
                      onFocus={() => {
                        if (!expanded && !memory) prepareIllustration(features[index][2])
                      }}
                      aria-describedby={
                        expanded && (drive || memory) ? panel + '-action' : undefined
                      }
                      onClick={() => {
                        if (expanded && (drive || memory)) {
                          setPaused((value) => !value)
                          return
                        }
                        if (drive) setPaused(false)
                        if (memory) pauseMemory()
                        setActive(index)
                      }}
                    >
                      {label}
                    </button>
                  </h4>
                  {expanded && (drive || memory) && (
                    <span hidden id={panel + '-action'}>
                      {paused ? 'Resume slideshow' : 'Pause slideshow'}
                    </span>
                  )}
                  <div id={panel} className="project-point-detail" aria-hidden={!expanded}>
                    <div>
                      <p>{description}</p>
                    </div>
                  </div>
                </li>
              )
            })}
          </ul>
        </div>
        <div
          className="project-card-media"
          aria-hidden={
            !memory &&
            !drive &&
            Illustration !== DocumentWorkbench &&
            Illustration !== CitationExample
          }
        >
          {memory ? <MemoryDemo onInteract={pauseMemory} /> : Illustration && <Illustration />}
        </div>
      </div>
    </section>
  )
}

export function ProjectCards() {
  const stack = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const root = stack.current
    if (!root) return
    const sheets = Array.from(root.children) as HTMLElement[]
    const media = sheets.map((sheet) =>
      sheet.matches('[aria-labelledby="cloud-drive-title"], [aria-labelledby="memory-title"]')
        ? sheet.querySelector<HTMLElement>('.project-card-media')
        : null,
    )
    // A sticky sheet can be inside the viewport but covered by the next one.
    // Only count the exposed part, and keep covered controls out of the tab order.
    let frame = 0
    function sync() {
      frame = 0
      const boxes = sheets.map((sheet) => sheet.getBoundingClientRect())
      boxes.forEach((box, index) => {
        const sheet = sheets[index]
        const edge = boxes[index + 1]?.top ?? box.bottom
        // For tall cards, the document or draft can fill the whole viewport.
        const panel = media[index]
        const target =
          box.height > window.innerHeight && panel ? panel.getBoundingClientRect() : box
        const visible = Math.min(target.bottom, edge, window.innerHeight) - Math.max(target.top, 0)
        const threshold =
          (panel ? Math.min(window.innerHeight, target.height) : target.height) * 0.55
        sheet.toggleAttribute('data-playing', !document.hidden && visible >= threshold)
        sheet.toggleAttribute('inert', edge <= box.top + 1)
      })
    }
    function schedule() {
      if (!frame) frame = requestAnimationFrame(sync)
    }
    sync()
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule)
    document.addEventListener('visibilitychange', schedule)
    return () => {
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
      document.removeEventListener('visibilitychange', schedule)
      cancelAnimationFrame(frame)
    }
  }, [])

  return (
    <div className="project-stack-cards" ref={stack}>
      {cards.map((card) => (
        <ProjectCard key={card.id} card={card} />
      ))}
    </div>
  )
}
