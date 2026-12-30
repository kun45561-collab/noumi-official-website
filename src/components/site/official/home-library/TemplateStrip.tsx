'use client'

import { type ReactNode, useEffect, useRef } from 'react'
import { recoverCover } from '../../recover-library-cover'
import { previewMargin } from '../homePreviews'
import styles from './HomeLibrary.module.css'

// Each stack travels the same distance at the same speed. Wrap it only when
// completely offscreen, so each document still has exactly one link and tab stop.
export function TemplateStrip({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  const captionRef = useRef<HTMLSpanElement>(null)
  useEffect(() => {
    const rail = ref.current!
    const caption = captionRef.current!
    const intro = rail.parentElement!.querySelector('.' + styles.invitation)!
    rail.querySelectorAll('img').forEach(recoverCover)
    if (!rail.animate || !window.IntersectionObserver || !window.ResizeObserver) return
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)')
    const stacks = Array.from(rail.children) as HTMLElement[]
    let visible = false
    let hovering = false
    let distance = 0
    let speed = 0
    let animations: Animation[] = []
    let drag: { x: number; id: number } | null = null

    function sync() {
      const playing = visible && !hovering && !drag && !rail.querySelector(':focus-visible')
      for (const anim of animations) {
        if (playing) anim.play()
        else anim.pause()
      }
    }

    function layout() {
      caption.hidden = true
      const elapsed = Number(animations[0]?.currentTime ?? 0)
      for (const anim of animations) anim.cancel()
      animations = []
      delete rail.dataset.moving
      if (reduce.matches) return
      const gap = parseFloat(getComputedStyle(rail).columnGap)
      const widths = stacks.map((stack) => stack.getBoundingClientRect().width)
      distance = widths.reduce((total, width) => total + width + gap, 0)
      if (distance - Math.max(...widths) <= rail.clientWidth) return
      rail.scrollLeft = 0
      rail.dataset.moving = ''
      speed = Math.min(12, Math.max(6, rail.clientWidth / 140)) / 1000
      // Start narrow screens with the architecture and dashboard examples.
      const origin =
        rail.clientWidth * 0.042 + (rail.clientWidth <= 760 ? (stacks[4]?.offsetLeft ?? 0) : 0)
      let left = 0
      animations = stacks.map((stack, i) => {
        const start = distance - left - widths[i]
        left += widths[i] + gap
        const anim = stack.animate(
          [
            { transform: 'translateX(' + start + 'px)' },
            { transform: 'translateX(' + (start - distance) + 'px)' },
          ],
          {
            duration: distance / speed,
            iterations: Infinity,
            delay: -(start + origin) / speed,
          },
        )
        anim.currentTime = elapsed
        return anim
      })
      sync()
    }

    function shift(dx: number) {
      if (!animations.length) {
        rail.scrollLeft += dx
        return
      }
      // All stacks share the same clock. A drag changes its position, not its speed.
      const elapsed = Number(animations[0].currentTime)
      const duration = distance / speed
      const next = (((elapsed + dx / speed) % duration) + duration) % duration
      for (const anim of animations) anim.currentTime = next
    }
    // Anchor the label to the visible part of a sheet. The strip clips on both
    // sides, so a label inside a moving sheet could disappear off the edge.
    function hover(event: PointerEvent) {
      const link = event.pointerType === 'mouse' && (event.target as Element).closest('a')
      hovering = !!link
      sync()
      if (rail.querySelector(':focus-visible')) return
      caption.hidden = true
      if (link && !drag) showCaption(link, event.clientY)
    }
    function showCaption(link: HTMLElement, pointerY?: number) {
      const bounds = rail.getBoundingClientRect()
      const paper = link.getBoundingClientRect()
      const title = intro.getBoundingClientRect()
      const left = Math.max(bounds.left, paper.left)
      const right = Math.min(bounds.right, paper.right)
      const top = Math.max(bounds.top, paper.top)
      const bottom = Math.min(bounds.bottom, paper.bottom)
      const inset = 12

      caption.firstElementChild!.textContent = link.dataset.title ?? link.getAttribute('aria-label')
      caption.style.maxWidth = Math.max(126, right - left - 2 * inset) + 'px'
      caption.hidden = false
      const { width, height } = caption.getBoundingClientRect()
      const x = Math.min(left + inset, bounds.right - inset - width)
      let y = bottom - inset
      if (x + width > title.left && x < title.right && y > title.top && y - height < title.bottom) {
        const anchor = pointerY ?? (top + bottom) / 2
        // Keep the title and the primary action clear, even on a clipped sheet.
        y = anchor > title.top + title.height / 2 ? title.bottom + height + 4 : title.top - 4
      }
      caption.style.left = x - bounds.left + 'px'
      caption.style.top =
        Math.max(height + inset, Math.min(bounds.height - inset, y - bounds.top)) + 'px'
    }
    function focus(event: FocusEvent) {
      const link = event.target as HTMLElement
      sync()
      if (!link.matches(':focus-visible')) return
      // Native scrolling has a hard right edge. Put the last few sheets on the
      // right instead of letting the heading hide them in reduced-motion mode.
      const paper = link.getBoundingClientRect()
      const left = paper.left - rail.getBoundingClientRect().left
      const pastEnd = rail.scrollLeft + left > rail.scrollWidth - rail.clientWidth
      const target = !animations.length && pastEnd ? rail.clientWidth - paper.width - 16 : 16
      shift(left - target)
      showCaption(link)
    }
    function down(event: PointerEvent) {
      if (
        event.button !== 0 ||
        !event.isPrimary ||
        (!animations.length && event.pointerType !== 'mouse')
      )
        return
      caption.hidden = true
      drag = { x: event.clientX, id: event.pointerId }
      sync()
    }
    function move(event: PointerEvent) {
      if (!drag || drag.id !== event.pointerId) return
      const dx = drag.x - event.clientX
      if (!rail.hasPointerCapture(drag.id)) {
        if (Math.abs(dx) < 6) return
        rail.setPointerCapture(drag.id)
      }
      shift(dx)
      drag.x = event.clientX
    }
    function release(event: PointerEvent) {
      if (drag?.id !== event.pointerId) return
      drag = null
      sync()
    }

    const controller = new AbortController()
    const { signal } = controller
    const size = new ResizeObserver(layout)
    size.observe(rail)
    // Prepare the upper sheets first so the bottom row doesn't compete with
    // the document reader above the wall. Playback still waits for visibility.
    const previews = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue
          previews.unobserve(entry.target)
          if (entry.target instanceof HTMLImageElement) entry.target.loading = 'eager'
        }
      },
      { rootMargin: previewMargin(2200) },
    )
    for (const image of rail.querySelectorAll('img')) previews.observe(image)
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      sync()
    })
    observer.observe(rail)
    reduce.addEventListener('change', layout, { signal })
    rail.addEventListener('pointerover', hover, { signal })
    rail.addEventListener(
      'pointerleave',
      () => {
        if (!rail.querySelector(':focus-visible')) caption.hidden = true
        hovering = false
        sync()
      },
      { signal },
    )
    rail.addEventListener('focusin', focus, { signal })
    rail.addEventListener(
      'focusout',
      () => {
        caption.hidden = true
        queueMicrotask(sync)
      },
      { signal },
    )
    rail.addEventListener('pointerdown', down, { signal })
    rail.addEventListener('pointermove', move, { signal })
    window.addEventListener('pointerup', release, { signal })
    window.addEventListener('pointercancel', release, { signal })
    rail.addEventListener(
      'wheel',
      (event) => {
        if (
          animations.length &&
          !event.ctrlKey &&
          Math.abs(event.deltaX) > Math.abs(event.deltaY)
        ) {
          event.preventDefault()
          caption.hidden = true
          shift(event.deltaX)
        }
      },
      { passive: false, signal },
    )

    return () => {
      controller.abort()
      size.disconnect()
      previews.disconnect()
      observer.disconnect()
      for (const anim of animations) anim.cancel()
    }
  }, [])
  return (
    <>
      <span ref={captionRef} className={styles.caption} aria-hidden="true" hidden>
        <span />
        <svg
          width="13"
          height="13"
          viewBox="0 0 20 20"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M5 15 15 5M5 5h10v10" />
        </svg>
      </span>
      <div
        ref={ref}
        className={styles.wall}
        onErrorCapture={(event) => {
          if (event.target instanceof HTMLImageElement) recoverCover(event.target)
        }}
      >
        {children}
      </div>
    </>
  )
}
