'use client'

import { useEffect, useRef } from 'react'
import { COOKIE_CONSENT_CHANGE_EVENT } from '@/lib/site/consent'
import { previewMargin } from './homePreviews'
import styles from './OfficialSecurityVisual.module.css'

// A small derivative of the existing Free Library statement of work, page 1.
const samplePage = '/assets/home/sow-page.webp'
const lockedPage = '/assets/home/sow-locked.webp'
const cycle = 8000
const reducedQuery = '(prefers-reduced-motion: reduce)'
type Illustration = ReturnType<typeof import('./securityMotion').createEncryptionArt>

// On the flat renderer, dissolve the whole sheet so the lock and the light
// around it appear intact, even on devices without WebGL.
// The still is requested only on this path, or when motion is disabled.
function flatArt(surface: HTMLCanvasElement, paper: HTMLImageElement) {
  const frame = new Image()
  let lastTime = 0
  let previous = -1
  let released = false
  let ready = false
  function paint(seconds: number) {
    lastTime = seconds
    if (!ready) return
    const t = Math.max(0, Math.min(1, (seconds - 1.05) / 1.65, (cycle / 1000 - seconds) / 0.96))
    if (t === previous) return
    previous = t
    const locked = t * t * (3 - 2 * t)
    surface.style.opacity = String(locked)
    paper.style.opacity = String((1 - locked) ** 2)
  }
  frame.onload = () => {
    if (released) return
    surface.style.backgroundImage = 'url(' + lockedPage + ')'
    ready = true
    paint(lastTime)
  }
  frame.src = lockedPage
  return {
    paint,
    resize() {},
    dispose() {
      released = true
      frame.onload = null
      surface.style.removeProperty('background-image')
      surface.style.removeProperty('opacity')
      paper.style.removeProperty('opacity')
    },
  }
}

export function OfficialSecurityVisual() {
  const replay = useRef<HTMLButtonElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const page = useRef<HTMLImageElement>(null)

  useEffect(() => {
    const target = replay.current
    const image = page.current
    const surface = canvas.current
    if (!target || !image || !surface) return

    const reduced = window.matchMedia(reducedQuery)
    let art: Illustration
    let inView = !('IntersectionObserver' in window)
    let near = inView
    let elapsed = 0
    let frame = 0
    let last: number | undefined
    let loading = false
    let disposed = false
    let lost = false
    let releaseTimer: number | undefined
    let version = 0

    function render() {
      if (!art) return
      art.paint(elapsed / 1000)
      const phase = elapsed < 650 ? 'file' : elapsed < 3400 ? 'transfer' : 'delivered'
      if (target.dataset.phase !== phase) target.dataset.phase = phase
    }
    function tick(now: number) {
      frame = 0
      if (!inView || document.hidden || !art) return
      if (reduced.matches) {
        preference()
        return
      }
      elapsed = (elapsed + (last === undefined ? 0 : Math.max(0, Math.min(80, now - last)))) % cycle
      last = now
      render()
      frame = requestAnimationFrame(tick)
    }
    function stop() {
      cancelAnimationFrame(frame)
      frame = 0
      last = undefined
    }
    function release() {
      stop()
      version++
      loading = false
      art?.dispose()
      art = null
      surface.width = 1
      surface.height = 1
      delete target.dataset.renderer
      delete target.dataset.phase
      target.disabled = true
    }
    function update() {
      if (inView && art && !document.hidden && !reduced.matches) {
        if (!frame) frame = requestAnimationFrame(tick)
      } else stop()
    }
    function restart() {
      elapsed = 0
      last = undefined
      if (inView && !document.hidden) render()
      update()
    }
    async function prepare() {
      if (disposed || !near || reduced.matches || document.hidden || loading || art) return
      loading = true
      const token = ++version
      const create = import('./securityMotion')
        .then((m) => m.createEncryptionArt)
        .catch((): null => null)
      image.loading = 'eager'
      try {
        await image.decode()
      } catch {
        if (disposed || version !== token) return
        loading = false
        target.disabled = true
        target.dataset.phase = 'delivered'
        if (!image.src.endsWith(lockedPage)) image.src = lockedPage
        return
      }
      const factory = await create
      if (disposed || version !== token) return
      loading = false
      if (!near || document.hidden || reduced.matches || !image.currentSrc.endsWith(samplePage))
        return
      if (!lost && factory) {
        try {
          art = factory(surface, image)
        } catch {
          art = null
        }
      }
      target.dataset.renderer = art ? 'gpu' : 'flat'
      if (!art) art = flatArt(surface, image)
      target.disabled = false
      render()
      update()
    }
    function preference() {
      release()
      elapsed = 0
      if (!image.src.endsWith(samplePage)) image.src = samplePage
      if (reduced.matches) target.dataset.phase = 'delivered'
      else void prepare()
    }
    function visibility() {
      if (!document.hidden) void prepare()
      update()
    }
    function onContextLost(event: Event) {
      event.preventDefault()
      lost = true
      release()
      void prepare()
    }
    function onContextRestored() {
      lost = false
      release()
      void prepare()
    }
    function onConsentChange() {
      const panel = document.querySelector('.cookie-consent__panel')?.getBoundingClientRect()
      const rect = target.getBoundingClientRect()
      if (
        inView &&
        panel &&
        panel.top < rect.bottom &&
        panel.bottom > rect.top &&
        panel.left < rect.right &&
        rect.left < panel.right
      )
        restart()
    }
    // Prepare close to the section. Never start its clock before it is visible.
    const preload = inView
      ? null
      : new IntersectionObserver(
          ([entry]) => {
            near = entry.isIntersecting
            window.clearTimeout(releaseTimer)
            if (near) void prepare()
            else if (art) releaseTimer = window.setTimeout(release, 15000)
          },
          { rootMargin: previewMargin(1600) },
        )
    const observer = inView
      ? null
      : new IntersectionObserver(
          ([entry]) => {
            if (entry.intersectionRatio >= 0.55) {
              inView = true
              near = true
              window.clearTimeout(releaseTimer)
              void prepare()
            } else if (!entry.isIntersecting) {
              inView = false
              elapsed = 0
            }
            update()
          },
          { threshold: [0, 0.55] },
        )
    let previousWidth = surface.clientWidth
    const resize =
      typeof ResizeObserver === 'undefined'
        ? null
        : new ResizeObserver(() => {
            if (!art || surface.clientWidth === previousWidth) return
            previousWidth = surface.clientWidth
            art.resize()
            render()
          })
    preload?.observe(target)
    observer?.observe(target)
    resize?.observe(surface)
    target.addEventListener('click', restart)
    surface.addEventListener('webglcontextlost', onContextLost)
    surface.addEventListener('webglcontextrestored', onContextRestored)
    reduced.addEventListener('change', preference)
    document.addEventListener('visibilitychange', visibility)
    window.addEventListener(COOKIE_CONSENT_CHANGE_EVENT, onConsentChange)
    if (reduced.matches) target.dataset.phase = 'delivered'
    else void prepare()
    return () => {
      disposed = true
      window.clearTimeout(releaseTimer)
      preload?.disconnect()
      observer?.disconnect()
      resize?.disconnect()
      target.removeEventListener('click', restart)
      surface.removeEventListener('webglcontextlost', onContextLost)
      surface.removeEventListener('webglcontextrestored', onContextRestored)
      reduced.removeEventListener('change', preference)
      document.removeEventListener('visibilitychange', visibility)
      window.removeEventListener(COOKIE_CONSENT_CHANGE_EVENT, onConsentChange)
      release()
    }
  }, [])

  return (
    <figure id="security-encryption" className={styles.visual}>
      <button
        ref={replay}
        className={styles.demo}
        type="button"
        disabled
        data-analytics-event="official_cta_clicked"
        data-analytics-action="replay"
        data-analytics-cta-id="official_security_replay"
        data-analytics-placement="security"
        aria-label="Replay how Noumi encrypts a sample statement of work"
        onFocus={({ currentTarget }) => {
          // Keep a quick Shift+Tab return from leaving the focused artwork off screen.
          if (currentTarget.matches(':focus-visible'))
            currentTarget.scrollIntoView({ block: 'center', behavior: 'instant' })
        }}
      >
        <span className={styles.art} aria-hidden="true">
          <picture>
            <source media={reducedQuery} srcSet={lockedPage} />
            <img
              ref={page}
              src={samplePage}
              className={styles.sheet}
              loading="lazy"
              decoding="async"
              alt="Sample statement of work in the Noumi encryption demo"
            />
          </picture>
          <canvas ref={canvas} width="1" height="1" />
        </span>
      </button>
      <figcaption className={styles.description}>
        A sample statement of work dissolves into a field of ciphertext. A closed padlock appears at
        the center.
      </figcaption>
    </figure>
  )
}
