'use client'

import { useEffect, useRef, useState } from 'react'
import styles from './security.module.css'

type Group = { id: string; title: string; items: { id: string; title: string }[] }

export function SecurityContents({ groups }: { groups: Group[] }) {
  const [activeId, setActiveId] = useState('')
  const [open, setOpen] = useState(false)
  const toggle = useRef<HTMLButtonElement>(null)
  const navRef = useRef<HTMLElement>(null)

  useEffect(() => {
    const headings = groups
      .flatMap((group) => [group.id, ...group.items.map((item) => item.id)])
      .map((id) => document.getElementById(id))
      .filter((heading): heading is HTMLElement => Boolean(heading))
    let frame = 0
    let readingLine = 0
    // Use the same offset for in-page links and the reading position. On mobile
    // this includes the compact contents bar underneath the shared header.
    const measure = () => {
      const margin = headings[0] && parseFloat(getComputedStyle(headings[0]).scrollMarginTop)
      readingLine =
        margin > 0
          ? margin + 6
          : Math.max((header?.getBoundingClientRect().bottom ?? 70) + 48, window.innerHeight * 0.3)
      schedule()
    }
    const update = () => {
      frame = 0
      let current = ''
      for (const heading of headings) {
        if (heading.getBoundingClientRect().top > readingLine) break
        current = heading.id
      }
      // On a tall display the document may end before the last anchor
      // can reach the reading line. Keep the requested section selected.
      const root = document.documentElement
      if (window.scrollY > 0 && window.scrollY + window.innerHeight >= root.scrollHeight - 1) {
        const target = headings.find((heading) => '#' + heading.id === window.location.hash)
        current =
          target && target.getBoundingClientRect().top >= readingLine - 6
            ? target.id
            : (headings.at(-1)?.id ?? current)
      }
      setActiveId(current)
    }
    const schedule = () => {
      if (!frame) frame = window.requestAnimationFrame(update)
    }
    const header = document.querySelector('.official-persistent-header')
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(measure)
    if (header) observer?.observe(header)
    measure()
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', measure)
    window.addEventListener('hashchange', schedule)
    return () => {
      observer?.disconnect()
      window.cancelAnimationFrame(frame)
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', measure)
      window.removeEventListener('hashchange', schedule)
    }
  }, [groups])

  useEffect(() => {
    const nav = navRef.current
    if (!nav || !activeId) return
    const mobile = window.innerWidth <= 900
    if (mobile && !open) return
    const scroller = mobile ? nav.querySelector('ol') : nav
    if (!scroller) return
    const link = nav.querySelector<HTMLElement>('[aria-current="location"]')
    if (!link) return
    // The cookie notice and mobile browser chrome can change the available
    // height while the index is open.
    const reveal = () => {
      const bounds = scroller.getBoundingClientRect()
      const item = link.getBoundingClientRect()
      if (item.top < bounds.top + 16) scroller.scrollTop -= bounds.top + 16 - item.top
      else if (item.bottom > bounds.bottom - 16)
        scroller.scrollTop += item.bottom - bounds.bottom + 16
    }
    reveal()
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(reveal)
    observer?.observe(scroller)
    return () => observer?.disconnect()
  }, [activeId, open])

  useEffect(() => {
    if (!open) return
    const outside = (event: Event) => {
      if (event.target instanceof Node && !navRef.current?.contains(event.target)) setOpen(false)
    }
    const close = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false)
        toggle.current?.focus()
      }
    }
    document.addEventListener('pointerdown', outside)
    document.addEventListener('focusin', outside)
    document.addEventListener('keydown', close)
    return () => {
      document.removeEventListener('pointerdown', outside)
      document.removeEventListener('focusin', outside)
      document.removeEventListener('keydown', close)
    }
  }, [open])

  const group = groups.find(
    (g) => g.id === activeId || g.items.some((item) => item.id === activeId),
  )

  return (
    <nav ref={navRef} className={styles.toc} aria-label="Security page contents">
      <p className={styles.kicker}>Contents</p>
      <button
        type="button"
        ref={toggle}
        aria-expanded={open}
        aria-controls="security-index"
        onClick={() => {
          const nav = navRef.current
          if (
            !open &&
            nav &&
            nav.getBoundingClientRect().top > parseFloat(getComputedStyle(nav).top) + 1
          ) {
            nav.scrollIntoView({ block: 'start', behavior: 'instant' })
          }
          setOpen(!open)
        }}
      >
        Contents
        <span>{group?.title}</span>
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
          <path
            d="m3 6 5 5 5-5"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </button>
      <ol
        id="security-index"
        onClick={(e) => {
          if (e.target instanceof Element && e.target.closest('a')) setOpen(false)
        }}
      >
        {groups.map((group) => {
          const inGroup = activeId === group.id || group.items.some((item) => item.id === activeId)
          return (
            <li key={group.id}>
              <a
                href={`#${group.id}`}
                data-active-group={inGroup || undefined}
                aria-current={activeId === group.id ? 'location' : undefined}
              >
                {group.title}
              </a>
              {group.items.length > 0 && (
                <ol>
                  {group.items.map((item) => (
                    <li key={item.id}>
                      <a
                        href={`#${item.id}`}
                        aria-current={activeId === item.id ? 'location' : undefined}
                      >
                        {item.title}
                      </a>
                    </li>
                  ))}
                </ol>
              )}
            </li>
          )
        })}
      </ol>
    </nav>
  )
}
