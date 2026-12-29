'use client'

import {
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react'
import styles from './HomeLibrary.module.css'

type Review = { id: string; href: string; content: ReactNode }
type Drag = { id: number; x: number; start: number; moved: boolean }

function wrap(value: number, length: number) {
  return ((value % length) + length) % length
}

export function ReviewRail({
  reviews,
  heading,
  summary,
}: {
  reviews: Review[]
  heading: ReactNode
  summary: ReactNode
}) {
  const count = reviews.length
  const track = useRef<HTMLDivElement>(null)
  const drag = useRef<Drag | null>(null)
  const frame = useRef(0)
  const focusing = useRef(false)
  const wheelEnd = useRef(0)
  const current = useRef(0)
  const target = useRef(0)
  const [position, setPosition] = useState(0)
  const first = wrap(Math.floor(position), count)
  const fraction = position - Math.floor(position)

  // A position is measured in cards, so a resize never changes the current review.
  // Only wrap the rendering. The animation always travels in the requested direction.
  function display(value: number) {
    current.current = value
    setPosition(value)
  }

  function stop() {
    if (frame.current) cancelAnimationFrame(frame.current)
    window.clearTimeout(wheelEnd.current)
    frame.current = 0
  }

  const slide = useCallback((to: number) => {
    stop()
    target.current = to
    const start = current.current
    if (start === to || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      display(to)
      return
    }
    let began: number | undefined
    const tick = (now: number) => {
      began ??= now
      const t = Math.min(1, (now - began) / 360)
      if (t < 1) {
        display(start + (to - start) * (1 - (1 - t) ** 3))
        frame.current = requestAnimationFrame(tick)
      } else {
        frame.current = 0
        display(to)
      }
    }
    frame.current = requestAnimationFrame(tick)
  }, [])

  function advance(direction: number) {
    // Queue every click, including clicks that arrive before the current step ends.
    const pending = target.current - current.current
    const start =
      pending * direction >= 0
        ? target.current
        : direction > 0
          ? Math.floor(current.current)
          : Math.ceil(current.current)
    slide(start + direction)
  }

  function stride() {
    const rail = track.current!
    return (
      rail.children[0].getBoundingClientRect().width + parseFloat(getComputedStyle(rail).columnGap)
    )
  }

  useEffect(() => {
    const rail = track.current!
    rail.dataset.loop = ''
    function wheel(event: WheelEvent) {
      if (event.ctrlKey || Math.abs(event.deltaX) <= Math.abs(event.deltaY)) return
      event.preventDefault()
      stop()
      const step = stride()
      const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? step : 1
      display(current.current + (event.deltaX * unit) / step)
      target.current = Math.round(current.current)
      wheelEnd.current = window.setTimeout(() => slide(target.current), 110)
    }
    rail.addEventListener('wheel', wheel, { passive: false })
    return () => {
      stop()
      rail.removeEventListener('wheel', wheel)
      delete rail.dataset.loop
    }
  }, [slide])

  function navigate(event: KeyboardEvent<HTMLDivElement>) {
    if (event.altKey || event.metaKey || event.ctrlKey) return
    const direction = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0
    if (!direction && event.key !== 'Home' && event.key !== 'End') return
    event.preventDefault()
    const rail = event.currentTarget
    const end = event.key === 'End' ? count - 1 : 0
    if (event.target === rail) {
      if (direction) advance(direction)
      else slide(target.current - wrap(target.current, count) + end)
      return
    }
    const index = Number((event.target as HTMLElement).dataset.review)
    const next = direction ? wrap(index + direction, count) : end
    const card = rail.children[next] as HTMLElement
    const bounds = rail.getBoundingClientRect()
    const box = card.getBoundingClientRect()
    const fullyVisible = box.left >= bounds.left - 1 && box.right <= bounds.right + 1
    if (
      direction &&
      (frame.current ||
        !fullyVisible ||
        (direction < 0 && box.left > (event.target as HTMLElement).getBoundingClientRect().left))
    )
      advance(direction)
    focusing.current = direction !== 0
    card.focus({ preventScroll: true })
    focusing.current = false
  }

  function reveal(card: HTMLAnchorElement, index: number) {
    if (focusing.current || !card.matches(':focus-visible')) return
    const bounds = track.current!.getBoundingClientRect()
    const box = card.getBoundingClientRect()
    if (box.left >= bounds.left - 1 && box.right <= bounds.right + 1 && !frame.current) return
    const distance = wrap(index - target.current, count)
    slide(target.current + (distance === count - 1 ? -1 : distance))
  }

  function startDrag(event: PointerEvent<HTMLDivElement>) {
    if (event.button !== 0 || !event.isPrimary) return
    drag.current = { id: event.pointerId, x: event.clientX, start: current.current, moved: false }
  }

  function moveDrag(event: PointerEvent<HTMLDivElement>) {
    const action = drag.current
    if (!action || event.pointerId !== action.id) return
    const dx = action.x - event.clientX
    if (!action.moved) {
      if (Math.abs(dx) < 6) return
      stop()
      action.start = current.current
      event.currentTarget.setPointerCapture(action.id)
      event.currentTarget.dataset.dragging = ''
      action.moved = true
    }
    display(action.start + dx / stride())
  }

  function endDrag(event: PointerEvent<HTMLDivElement>) {
    const action = drag.current
    if (!action || action.id !== event.pointerId) return
    drag.current = null
    if (!action.moved) return
    delete event.currentTarget.dataset.dragging
    const delta = current.current - action.start
    const step = Math.abs(delta * stride()) >= 36 && Math.abs(delta) < 1
    slide(step ? Math.round(action.start) + Math.sign(delta) : Math.round(current.current))
  }

  return (
    <>
      <div className={styles.actions}>
        {heading}
        {summary}
        <div className={styles.controls}>
          {[-1, 1].map((direction) => (
            <button
              key={direction}
              type="button"
              aria-label={direction < 0 ? 'Previous review' : 'Next review'}
              aria-controls="review-rail"
              onClick={() => advance(direction)}
            >
              <svg
                width="20"
                height="20"
                aria-hidden="true"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.7"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d={direction < 0 ? 'M20 12H4m7-7-7 7 7 7' : 'M4 12h16m-7-7 7 7-7 7'} />
              </svg>
            </button>
          ))}
        </div>
      </div>
      <div
        id="review-rail"
        ref={track}
        role="region"
        aria-label="G2 reviews"
        tabIndex={0}
        className={styles.rail}
        data-first={first}
        data-moving={fraction > 0 || undefined}
        style={{ '--offset': fraction } as CSSProperties}
        onKeyDown={navigate}
        onPointerDown={startDrag}
        onPointerMove={moveDrag}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onLostPointerCapture={endDrag}
      >
        {reviews.map(({ id, href, content }, index) => (
          <a
            key={id}
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            draggable={false}
            className={styles.card}
            style={{ order: wrap(index - first, count) }}
            data-review={index}
            onFocus={(event) => reveal(event.currentTarget, index)}
          >
            {content}
          </a>
        ))}
        {/* With 3.5 visible slots, a card can briefly straddle both edges.
            Only paint its entering edge. Keep exactly four links and tab stops. */}
        {fraction > 0 && (
          <div
            aria-hidden="true"
            className={styles.card}
            style={{ order: count }}
            data-review={first}
          >
            {reviews[first].content}
          </div>
        )}
      </div>
    </>
  )
}
