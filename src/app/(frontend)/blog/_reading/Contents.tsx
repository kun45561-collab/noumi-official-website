'use client'
import { useEffect, useRef, useState } from 'react'
export default function Contents({
  sections,
  trial,
}: {
  sections: string[][]
  trial?: { url: string; label: string }
}) {
  const [current, setCurrent] = useState('')
  const [copy, setCopy] = useState('Copy link')
  const mobile = useRef<HTMLDetailsElement>(null)
  const progress = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const text = document.querySelector('.tpText')
    const end = document.getElementById('blog-related-title')
    const closeOutside = (e: Event) => {
      if (e.target instanceof Node && !mobile.current?.contains(e.target) && mobile.current)
        mobile.current.open = false
    }
    document.addEventListener('pointerdown', closeOutside)

    const images = document.querySelectorAll<HTMLImageElement>('.tp .blog-related img')
    const show = () =>
      images.forEach((img) => {
        if (img.naturalWidth) img.classList.add('tpLoaded')
      })
    images.forEach((img) => img.addEventListener('load', show))
    show()
    const headings = sections.map(([id]) => document.getElementById(id))
    function update() {
      if (progress.current && text) {
        const rect = text.getBoundingClientRect()
        const bottom = end?.getBoundingClientRect().top ?? rect.bottom
        const offset = matchMedia('(max-width:1120px)').matches ? 118 : 90
        const ratio =
          (offset - rect.top) / Math.max(1, bottom - rect.top - window.innerHeight + offset)
        progress.current.style.transform = 'scaleX(' + Math.max(0, Math.min(1, ratio)) + ')'
      }
      let active = ''
      for (const heading of headings)
        if (heading && heading.getBoundingClientRect().top <= 150) active = heading.id
      setCurrent(active)
    }
    update()
    window.addEventListener('scroll', update, { passive: true })
    window.addEventListener('resize', update)
    const resize = new ResizeObserver(update)
    if (text) resize.observe(text)
    return () => {
      resize.disconnect()
      document.removeEventListener('pointerdown', closeOutside)
      window.removeEventListener('resize', update)
      window.removeEventListener('scroll', update)
      images.forEach((img) => img.removeEventListener('load', show))
    }
  }, [sections])
  async function share() {
    const url = window.location.origin + window.location.pathname
    try {
      if (navigator.clipboard) await navigator.clipboard.writeText(url)
      else {
        const input = document.createElement('textarea')
        input.value = url
        document.body.appendChild(input)
        input.select()
        const ok = document.execCommand('copy')
        input.remove()
        if (!ok) throw Error()
      }
      setCopy('Link copied')
      setTimeout(() => setCopy('Copy link'), 2000)
    } catch {
      window.prompt('Copy this link', url)
    }
  }
  const links = sections.map(([id, label]) => (
    <a
      key={id}
      href={'#' + id}
      aria-current={current === id ? 'location' : undefined}
      onClick={() => {
        if (mobile.current) mobile.current.open = false
      }}
    >
      {label}
    </a>
  ))
  return (
    <>
      <div className="tpProgress" ref={progress} aria-hidden="true" />
      <nav className="tpNav" aria-label="Article contents">
        <div>
          <strong>Table of contents</strong>
          {links}
          <button type="button" onClick={share} aria-live="polite">
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
              aria-hidden="true"
            >
              <path d="M9 15l6-6m-5 0 4-4a4 4 0 016 6l-4 4m-2 0-4 4a4 4 0 01-6-6l4-4" />
            </svg>
            {copy}
          </button>
        </div>
        {trial && (
          <a
            className="tpJump"
            data-analytics-event="official_cta_clicked"
            data-analytics-placement="mobile"
            data-analytics-cta-id="blog_mobile_try_free"
            href={trial.url}
          >
            {trial.label}
          </a>
        )}
        <details
          ref={mobile}
          onKeyDown={(e) => {
            if (e.key === 'Escape') {
              e.currentTarget.open = false
              e.currentTarget.querySelector('summary')?.focus()
            }
          }}
        >
          <summary>Table of contents</summary>
          <div className="tpMenu">{links}</div>
        </details>
      </nav>
    </>
  )
}
