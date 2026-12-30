'use client'

import Link from 'next/link'
import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react'
import { HomePreview } from './HomePreview'
import { prepareNear } from './homePreviews'
import { productEntry } from './headlands/productEntry'
import styles from './Deliverables.module.css'

const assets: Record<string, [string, string]> = {
  roi: ['preview-documents/astervale-roi.webp', 'html'],
  architecture: ['project-examples/gallery/architecture.jpg', 'picture'],
  requirements: ['headlands/crm-page-7.webp', 'pdf'],
  matrix: ['project-examples/gallery/rfp-matrix.png', 'excel'],
  milestones: ['project-examples/gallery/milestones.png', 'picture'],
  slides: ['headlands/slide3.webp', 'ppt'],
  schedule: ['headlands/plan.webp', 'diagram'],
  prototype: ['headlands/dashboard.webp', 'html'],
  proposal: ['preview-documents/solution-1.webp', 'word'],
  handoff: ['create-deliverables/handoff.webp', 'excel'],
}

// The mobile rail uses a fixed ten-pixel unit except for the slide deck.
function previewSize(file: string) {
  switch (file) {
    case 'requirements':
    case 'proposal':
      return { widths: [336, 512, 784], sizes: '(max-width: 900px) 160px, min(16vw, 384px)' }
    case 'matrix':
    case 'milestones':
    case 'schedule':
    case 'prototype':
      return { widths: [304, 448, 704], sizes: '(max-width: 900px) 140px, min(14vw, 336px)' }
    case 'slides':
      return {
        widths: [600, 800, 1200],
        sizes: '(max-width: 900px) min(64vw, 300px), min(25vw, 600px)',
      }
    default:
      return { widths: [480, 720, 1080], sizes: '(max-width: 900px) 220px, min(22vw, 528px)' }
  }
}

function FileIcon({ type }: { type: string }) {
  if (type === 'diagram' || type === 'picture') {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="#c2b4ff" strokeWidth="2">
        <path
          d={
            type === 'diagram'
              ? 'M9 3h6v5H9ZM3 16h6v5H3Zm12 0h6v5h-6ZM12 8v4m-6 4v-4h12v4'
              : 'M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2ZM3 17l5-5 3 3 4-5 6 6M10 8a1.5 1.5 0 1 0-3 0 1.5 1.5 0 1 0 3 0'
          }
        />
      </svg>
    )
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      alt=""
      draggable={false}
      loading="lazy"
      src={'/assets/se-use-cases/assets/icons/' + type + '.svg'}
    />
  )
}

const columns = [
  [['roi', 'Estimate the ROI.', 'Pilot costs and projected benefits']],
  [['architecture', 'Map the architecture.', 'Noumi deployment architecture diagram']],
  [['requirements', 'Define the requirements.', 'CRM requirements and target workflow']],
  [
    ['matrix', 'Build an RFP matrix.', 'AsterVale RFP clauses and requirements'],
    ['milestones', 'Plot the milestones.', 'Gantt chart of six project milestones'],
  ],
  [['slides', 'Prepare a pitch deck.', 'Proposal preparation time in the evaluation deck']],
  [
    ['schedule', 'Plan the rollout.', 'Timeline from kickoff to handover'],
    ['prototype', 'Prototype a dashboard.', 'ProjectHub dashboard with delivery dates'],
  ],
  [['proposal', 'Draft a proposal.', 'AsterVale pilot plan, deliverables and pricing']],
  [['handoff', 'Prepare the handoff.', 'Pilot actions, owners and deadlines']],
]

const subscribe = () => () => {}

export function Deliverables() {
  // The static previews can paint before their keyboard and pointer handlers are attached.
  const ready = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  )
  const rail = useRef<HTMLDivElement>(null)
  const [nearby, setNearby] = useState(false)
  const drag = useRef<number | null>(null)
  const moved = useRef(false)
  const origin = useRef(0)
  const touching = useRef(false)
  const viewer = useRef<HTMLDivElement>(null)
  const cleanup = useRef<(() => void) | null>(null)
  useEffect(() => () => cleanup.current?.(), [])

  // Native lazy-loading alone fetches the whole loop from the top of a phone.
  // Give it a head start before the rail enters view, independently of playback.
  useEffect(() => {
    if (nearby) return
    const el = rail.current!
    return prepareNear(el, 2200, () => {
      setNearby(true)
      // Only warm columns the visitor will actually see in the first frame.
      for (const button of el.querySelectorAll('button')) {
        const bounds = button.getBoundingClientRect()
        if (bounds.right > 0 && bounds.left < window.innerWidth) {
          const image = button.querySelector('img')
          if (image) image.loading = 'eager'
        }
      }
    })
  }, [nearby])

  async function preview(file: string) {
    // Resolve in the browser so OpenNext doesn't bundle this public module into the worker.
    const url = new URL(
      '/assets/home/project-examples/gallery/gallery.js?reader=6',
      window.location.origin,
    )
    const gallery = await import(/* webpackIgnore: true */ url.href)
    if (viewer.current) cleanup.current = gallery.mount(viewer.current, { previewFile: file })
  }

  const cycle = useRef(0)
  useLayoutEffect(() => {
    const el = rail.current!
    const center = () => {
      const previous = cycle.current
      const first = el.children[0].getBoundingClientRect()
      cycle.current = el.children[columns.length].getBoundingClientRect().left - first.left
      if (previous) {
        el.scrollLeft *= cycle.current / previous
        return
      }
      const middle = el.children[columns.length + 4] as HTMLElement
      el.scrollLeft = middle.offsetLeft + (middle.offsetWidth - el.clientWidth) / 2
    }
    center()
    const resize = new ResizeObserver(center)
    resize.observe(el)
    return () => resize.disconnect()
  }, [])

  useEffect(() => {
    const el = rail.current!
    const reduced = matchMedia('(prefers-reduced-motion: reduce)')
    const mouse = matchMedia('(any-hover: hover)')
    let frame = 0
    let start = 0
    let fraction = 0
    const animate = (now: number) => {
      const hovering = mouse.matches && el.matches(':hover')
      if (
        !hovering &&
        !el.matches(':focus-visible, :has(:focus-visible)') &&
        !touching.current &&
        !reduced.matches &&
        !viewer.current?.hasAttribute('data-modal')
      ) {
        fraction += Math.min(now - (start || now), 50) * 0.032
        const step = Math.floor(fraction)
        el.scrollLeft += step
        fraction -= step
      }
      start = now
      frame = requestAnimationFrame(animate)
    }
    const observer = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(frame)
      if (entry.isIntersecting) frame = requestAnimationFrame(animate)
    })
    observer.observe(el)
    return () => {
      observer.disconnect()
      cancelAnimationFrame(frame)
    }
  }, [])

  return (
    <section id="deliverables" className={styles.section} aria-labelledby="deliverables-heading">
      {/* Existing library links point to /#use-cases. */}
      <div id="use-cases" className={styles.legacyAnchor}>
        <h2 id="deliverables-heading">
          Get it all done
          <br />
          in one place.
        </h2>
      </div>
      <div className={styles.actions}>
        <Link className="noumi-modern-cta" href="/use-cases-library">
          Use Case Library
        </Link>
        <a className="noumi-modern-cta" href={productEntry('/')}>
          Try Noumi Free
        </a>
      </div>
      <div
        ref={rail}
        className={styles.rail}
        data-deferred={!nearby || undefined}
        role="region"
        aria-label="Project deliverables"
        tabIndex={0}
        onFocus={(e) => {
          setNearby(true)
          const item = e.target
          if (!item.matches('button:focus-visible')) return
          const viewport = e.currentTarget.getBoundingClientRect()
          const box = item.getBoundingClientRect()
          if (box.left < viewport.left + 6 || box.right > viewport.right - 6) {
            e.currentTarget.scrollLeft +=
              box.left - viewport.left + (box.width - viewport.width) / 2
          }
        }}
        onScroll={(e) => {
          const el = e.currentTarget
          const width = cycle.current
          if (!width) return
          const center = el.scrollLeft + el.clientWidth / 2
          const shift = center < width ? width : center >= 2 * width ? -width : 0
          if (shift) {
            el.scrollLeft += shift
            if (drag.current !== null) drag.current += shift
          }
        }}
        onTouchStart={() => {
          touching.current = true
        }}
        onTouchEnd={() => {
          touching.current = false
        }}
        onTouchCancel={() => {
          touching.current = false
        }}
        onPointerDown={(e) => {
          setNearby(true)
          moved.current = false
          if (e.pointerType !== 'mouse' || e.button !== 0) return
          origin.current = e.clientX
          drag.current = e.clientX + e.currentTarget.scrollLeft
        }}
        onPointerMove={(e) => {
          if (drag.current === null || !(e.buttons & 1)) return
          if (!moved.current && Math.abs(origin.current - e.clientX) < 5) return
          moved.current = true
          e.currentTarget.setPointerCapture(e.pointerId)
          e.currentTarget.scrollLeft = drag.current - e.clientX
        }}
        onPointerUp={() => {
          drag.current = null
        }}
        onLostPointerCapture={() => {
          drag.current = null
        }}
      >
        {[0, 1, 2].flatMap((copy) =>
          columns.map((column) => (
            <div
              className={styles[column[0][0]]}
              aria-hidden={copy !== 1}
              key={copy + column[0][0]}
            >
              {column.map(([file, prompt, alt]) => (
                <figure key={file}>
                  <figcaption>
                    {prompt}
                    <FileIcon type={assets[file][1]} />
                  </figcaption>
                  <button
                    type="button"
                    tabIndex={copy === 1 ? 0 : -1}
                    disabled={!ready}
                    aria-haspopup="dialog"
                    aria-label={'Preview ' + alt}
                    onClick={(e) => {
                      if (!e.detail || !moved.current) void preview(file)
                    }}
                  >
                    <HomePreview
                      name={file}
                      {...previewSize(file)}
                      alt={alt}
                      src={'/assets/home/' + assets[file][0]}
                    />
                  </button>
                </figure>
              ))}
            </div>
          )),
        )}
      </div>
      <div ref={viewer} className={styles.viewer} />
    </section>
  )
}
