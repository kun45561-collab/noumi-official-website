'use client'

import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { libraryPath, USECASE_LIBRARY_PATH } from '@/lib/site/usecase-library-routes'
import { OFFICIAL_PRODUCT_AUTH_URL } from '@/lib/site/official-site'
import content from './use-cases/content.json'
import { initializeCaseLayout, railPreview } from './use-cases/controller'
import { IconArrow } from '../free-library/icons'
import { FileIcon } from '../usecase-library/workspace/FileIcon'
import type { CardOutput } from '../usecase-library/card-outputs'
import { recoverCover } from '../recover-library-cover'
import { LazyFilm } from './LazyFilm'
import './use-cases/gallery.css'

const cases = content.cases
const withLazyImages = (html: string) =>
  html
    .replace(/<img\b(?![^>]*\bloading=)/g, '<img loading="lazy" decoding="async"')
    // Reviewed preview screenshots ship as WebP siblings; avoid fetching the PNG twice.
    .replace(/(src="\/assets\/se-use-cases\/assets\/previews\/[^"]+)\.(png|jpe?g)"/g, '$1.webp"')
    .replace(/<img\b[^>]* src="([^"]+\.webp)"[^>]*>/g, (tag, src) => {
      const preview = railPreview(src)
      if (!preview) return tag
      const attrs = 'sizes="' + preview.sizes + '" srcset="' + preview.srcset + '"'
      const img = tag.replace('<img ', '<img ' + attrs + ' ')
      return preview.first
        ? img.replace('loading="lazy"', 'loading="eager" fetchpriority="high"')
        : img
    })
const caseFromLocation = () => {
  const id = Number(new URLSearchParams(window.location.search).get('case'))
  return cases.some((item) => item.id === id) ? id : 1
}

/** Reuse the existing conversation, download links and document viewer. */
export function PresalesPlaybookExample({ caseId }: { caseId: number }) {
  const root = useRef<HTMLDivElement>(null)
  const entry = cases.find(({ id }) => id === caseId)
  useLayoutEffect(() => {
    if (root.current && entry) return initializeCaseLayout(root.current, entry.data)
  }, [entry])
  if (!entry) return null
  return (
    <div className="se-gallery">
      <div
        id="se-case-view"
        data-case={caseId}
        ref={root}
        dangerouslySetInnerHTML={{ __html: withLazyImages(entry.html) }}
      />
    </div>
  )
}

type PlaybookPick = {
  slug: string
  title: string
  task: string
  cover: string
  alt: string
  outputs: CardOutput[]
}

function PlaybookLibrary({ picks }: { picks: PlaybookPick[] }) {
  return (
    <nav className="playbook-related" id="case-library" aria-labelledby="playbook-library-heading">
      <h2 id="playbook-library-heading">
        <Link href={USECASE_LIBRARY_PATH}>
          Use Cases Library <IconArrow size={26} />
        </Link>
      </h2>
      <ul>
        {picks.map(({ slug, title, task, cover, alt, outputs }) => (
          <li key={slug}>
            <Link
              href={libraryPath(slug)}
              className="playbook-card"
              aria-labelledby={'pick-' + slug}
              aria-describedby={'task-' + slug + ' files-' + slug}
            >
              <span className="playbook-paper">
                <img
                  ref={recoverCover}
                  onError={(event) => recoverCover(event.currentTarget)}
                  src={cover}
                  srcSet={[360, 640, 880]
                    .map(
                      (w) =>
                        (w === 880 ? cover : cover.replace('.webp', '-' + w + '.webp')) +
                        ' ' +
                        w +
                        'w',
                    )
                    .join(', ')}
                  sizes="(max-width: 739px) min(86vw, 436px), (max-width: 1240px) 27vw, 310px"
                  width={880}
                  height={545}
                  loading="lazy"
                  decoding="async"
                  alt={alt}
                />
              </span>
              <h3 id={'pick-' + slug}>{title}</h3>
              <p id={'task-' + slug}>{task}</p>
              <span className="playbook-outputs" id={'files-' + slug}>
                {outputs.map(({ format, label, count }) => (
                  <span key={format}>
                    <FileIcon name={label} format={format} />
                    {label}
                    {count > 1 && ' ×' + count}
                  </span>
                ))}
                <IconArrow size={20} />
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  )
}

/** All markup is reviewed repository content, never CMS/user-supplied HTML. */
export function OfficialUseCasesGallery({ picks = [] }: { picks?: PlaybookPick[] }) {
  const [selected, setSelected] = useState(1)
  const root = useRef<HTMLDivElement>(null)
  const sidebar = useRef<HTMLElement>(null)
  const gallery = useRef<HTMLDivElement>(null)
  const stage = useRef<HTMLDivElement>(null)
  const selectedIndex = cases.findIndex((item) => item.id === selected)
  const entry = cases[selectedIndex]

  useLayoutEffect(() => {
    if (!root.current) return
    return initializeCaseLayout(root.current, entry.data)
  }, [entry])

  useEffect(() => {
    const restore = () => {
      setSelected(caseFromLocation())
      // Accept older case links, then keep the public address clean.
      const url = new URL(window.location.href)
      if (url.searchParams.has('case')) {
        url.searchParams.delete('case')
        window.history.replaceState(window.history.state, '', url)
      }
    }
    restore()
    window.addEventListener('popstate', restore)
    return () => window.removeEventListener('popstate', restore)
  }, [])

  useEffect(() => {
    const nav = sidebar.current
    const host = gallery.current
    if (!nav || !host) return
    let disposed = false
    const reveal = () => {
      if (disposed) return
      const current = nav.querySelector<HTMLElement>('[aria-current="page"]')
      if (!current) return
      const box = nav.getBoundingClientRect()
      const item = current.getBoundingClientRect()
      if (matchMedia('(max-width:780px)').matches) {
        if (item.left < box.left + 8) nav.scrollLeft += item.left - box.left - 8
        else if (item.right > box.right - 8) nav.scrollLeft += item.right - box.right + 8
      } else {
        if (item.top < box.top + 8) nav.scrollTop += item.top - box.top - 8
        else if (item.bottom > box.bottom - 8) nav.scrollTop += item.bottom - box.bottom + 8
      }
    }
    // The official header can change height on narrow screens and at larger zoom levels.
    const header = document.querySelector<HTMLElement>('.site-header')
    const sizeHeader = () => {
      host.style.setProperty(
        '--gallery-header-height',
        `${header?.getBoundingClientRect().height || 70}px`,
      )
      reveal()
    }
    const observer = new ResizeObserver(sizeHeader)
    if (header) observer.observe(header)
    observer.observe(nav)
    sizeHeader()
    document.fonts.ready.then(reveal)
    return () => {
      disposed = true
      observer.disconnect()
    }
  }, [selected])

  const choose = (id: number) => {
    if (id !== selected && stage.current) {
      // A shorter case can pull the sticky sidebar out from under the pointer.
      // Return to the content start before replacing it, in the same paint.
      const top = stage.current.getBoundingClientRect().top
      const header = document.querySelector<HTMLElement>('.site-header')
      const offset =
        (header?.getBoundingClientRect().bottom || 70) +
        (matchMedia('(max-width:780px)').matches ? 0 : 12)
      if (top < offset) {
        window.scrollTo({ top: Math.max(0, window.scrollY + top - offset), behavior: 'instant' })
      }
    }
    setSelected(id)
  }

  return (
    <div className="se-gallery" ref={gallery}>
      <div className="showcase-shell">
        <header className="showcase-header">
          <div className="showcase-header-inner">
            <h1 className="official-delivery-headline" id="se-heroTitle">
              AI Use Cases for Presales and Solution Consultants
            </h1>
            <p className="showcase-intro">
              From discovery to sign-off, deliver with factual accuracy and professional quality.
            </p>
          </div>
        </header>
        <h2 className="showcase-section-title">Explore Presales Deliverables</h2>
        <div className="showcase-stage" ref={stage}>
          <nav aria-label="Use cases" className="showcase-sidebar" ref={sidebar}>
            {cases.map((item, index) => (
              <h2 className="showcase-case-heading" key={item.id}>
                <button
                  type="button"
                  className="showcase-case-link"
                  data-case={item.id}
                  aria-current={item.id === selected ? 'page' : undefined}
                  aria-label={`Case ${index + 1}: ${item.title}`}
                  // Layout/scroll can fire pointerenter without the mouse moving.
                  // Only actual pointer motion should preview a different case.
                  onPointerMove={(event) => {
                    if (
                      event.pointerType !== 'touch' &&
                      matchMedia('(hover:hover) and (pointer:fine)').matches
                    )
                      choose(item.id)
                  }}
                  onClick={() => choose(item.id)}
                >
                  <span className="case-number" data-number={index + 1} aria-hidden="true" />
                  <span className="case-title">{item.title}</span>
                </button>
              </h2>
            ))}
          </nav>
          <section className="showcase-case-panel" aria-labelledby="se-case-title">
            <p className="showcase-case-title" id="se-case-title">
              {entry.title}
            </p>
            <div
              id="se-case-view"
              ref={root}
              data-case={selected}
              dangerouslySetInnerHTML={{ __html: withLazyImages(entry.html) }}
            />
          </section>
        </div>
        <section className="showcase-video" aria-labelledby="use-cases-video-title">
          <h2 id="use-cases-video-title">
            See how Noumi empowers your work across the sales cycle.
          </h2>
          <div className="showcase-actions">
            <a
              className="hero-cta noumi-modern-cta"
              href={OFFICIAL_PRODUCT_AUTH_URL}
              id="se-heroCta"
              rel="noopener noreferrer"
              target="_blank"
            >
              Deliver with Noumi
            </a>
          </div>
          <LazyFilm
            ariaLabel="See how Noumi empowers your work across the sales cycle"
            sizes="(max-width: 900px) calc(100vw - 40px), 920px"
          />
        </section>
        {picks.length > 0 && <PlaybookLibrary picks={picks} />}
      </div>
    </div>
  )
}
