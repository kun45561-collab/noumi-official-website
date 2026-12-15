'use client'

import { useEffect, useRef } from 'react'
import styles from './security.module.css'

const still = '/assets/home/sow-locked.webp'
const paper = '/assets/home/sow-page.webp'
const reducedMotion = '(prefers-reduced-motion: reduce)'

// The same statement of work as the homepage, framed close up. Keep the
// seal in place after the first pass, with just the ciphertext moving.
const opening = 0.55
const locked = 4.65
const streamInterval = 1000 / 30

export function SecurityScene() {
  const canvas = useRef<HTMLCanvasElement>(null)
  const sheet = useRef<HTMLImageElement>(null)

  useEffect(() => {
    const surface = canvas.current
    const image = sheet.current
    if (!surface || !image) return
    const preference = window.matchMedia(reducedMotion)
    let scene: ReturnType<
      typeof import('@/components/site/official/securityMotion').createEncryptionArt
    > = null
    let visible = !('IntersectionObserver' in window)
    let frame = 0
    let time = opening
    let last = 0
    let needsResize = false
    let loading = false
    let failed = false
    let disposed = false
    let nextDraw = 0

    function release() {
      cancelAnimationFrame(frame)
      last = frame = nextDraw = 0
      scene?.dispose()
      scene = null
      surface.width = surface.height = 1
      delete surface.dataset.ready
    }
    function fallback() {
      release()
      failed = true
      image.src = still
    }
    function draw(now: number) {
      frame = 0
      if (!scene) return
      if (last) time += Math.max(0, Math.min(64, now - last)) / 1000
      last = now
      if (now >= nextDraw - 1) {
        scene.paint(time)
        if (time >= locked) {
          if (surface.dataset.ready !== 'complete') surface.dataset.ready = 'complete'
          // Space out sustained frames without changing speed on 90/120 Hz displays.
          nextDraw = (now - nextDraw > streamInterval ? now : nextDraw) + streamInterval
        } else if (!surface.dataset.ready) surface.dataset.ready = 'playing'
      }
      frame = requestAnimationFrame(draw)
    }
    async function start() {
      if (loading || failed || scene || disposed) return
      loading = true
      try {
        const [{ createEncryptionArt }] = await Promise.all([
          import('@/components/site/official/securityMotion'),
          image.decode(),
        ])
        if (disposed || !visible || preference.matches || document.hidden || failed) return
        scene = createEncryptionArt(surface, image, locked)
        if (!scene) {
          fallback()
          return
        }
        needsResize = false
        // Anchor elapsed time to the first RAF timestamp. The current frame
        // can predate synchronous shader compilation by hundreds of milliseconds.
        draw(0)
      } catch {
        if (!disposed && !preference.matches) fallback()
      } finally {
        loading = false
      }
    }
    function update() {
      surface.style.animationPlayState = visible && !document.hidden ? 'running' : 'paused'
      if (preference.matches) {
        time = opening
        release()
      } else if (!visible || document.hidden) {
        cancelAnimationFrame(frame)
        last = frame = nextDraw = 0
      } else if (!scene) {
        void start()
      } else {
        if (needsResize) resize()
        if (!frame) frame = requestAnimationFrame(draw)
      }
    }
    function resize() {
      if (!scene) return
      needsResize = !visible || document.hidden
      if (needsResize) return
      scene.resize()
      scene.paint(time)
    }
    const observer = visible
      ? null
      : new IntersectionObserver(([entry]) => {
          visible = entry.isIntersecting
          update()
        })
    observer?.observe(surface.parentElement?.parentElement ?? surface)
    const size = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(resize)
    if (size) size.observe(surface)
    else window.addEventListener('resize', resize)
    document.addEventListener('visibilitychange', update)
    surface.addEventListener('webglcontextlost', fallback)
    preference.addEventListener('change', update)
    update()
    return () => {
      disposed = true
      observer?.disconnect()
      size?.disconnect()
      window.removeEventListener('resize', resize)
      document.removeEventListener('visibilitychange', update)
      surface.removeEventListener('webglcontextlost', fallback)
      preference.removeEventListener('change', update)
      release()
    }
  }, [])

  return (
    <div className={styles.scene} aria-hidden="true">
      <div className={styles.lens}>
        <canvas ref={canvas} width="1" height="1" />
        <picture>
          <source media={`${reducedMotion}, (scripting: none)`} srcSet={still} />
          <img
            ref={sheet}
            src={paper}
            alt="Sample statement of work in the Noumi document encryption demo"
            width="1233"
            height="1595"
            fetchPriority="high"
            decoding="async"
          />
        </picture>
      </div>
    </div>
  )
}
