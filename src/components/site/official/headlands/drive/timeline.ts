'use client'

import { useEffect, useRef } from 'react'

/*
 * A tiny scene clock built on the Web Animations API.
 * Tracks are written in seconds; every track spans the whole scene so the
 * scene can be paused, resumed or seeked as one unit.
 */

type Value = string | number
export type Props = Record<string, Value>
/** [time in seconds, values reached at that time, easing used to get there] */
export type Key = [number, Props] | [number, Props, string]

export const EASE = {
  ui: 'cubic-bezier(.2,.8,.2,1)',
  move: 'cubic-bezier(.65,0,.35,1)',
  out: 'cubic-bezier(.16,1,.3,1)',
  in: 'cubic-bezier(.55,0,.75,.2)',
  pop: 'cubic-bezier(.34,1.45,.64,1)',
  linear: 'linear',
}

type Target = string | Element | null | undefined | (Element | null | undefined)[]

declare global {
  interface Window {
    __cds?: Record<string, Timeline>
  }
}

export class Timeline {
  private anims: Animation[] = []
  private ticks: ((t: number) => void)[] = []
  private raf = 0
  private clock: Animation
  private dispose?: () => void
  private playing = false

  constructor(
    readonly root: HTMLElement,
    readonly duration: number,
  ) {
    this.clock = root.animate([{ '--cds-clock': '0' }, { '--cds-clock': '1' }], {
      duration: duration * 1000,
      fill: 'both',
    })
    this.clock.pause()
  }

  private els(target: Target): Element[] {
    if (!target) return []
    if (typeof target === 'string') return Array.from(this.root.querySelectorAll(target))
    if (Array.isArray(target)) return target.filter(Boolean) as Element[]
    return [target]
  }

  /** Animate one or more elements through a list of keyed states. */
  add(target: Target, keys: Key[], options: { ease?: string; stagger?: number } = {}) {
    this.els(target).forEach((el, index) => {
      const shift = (options.stagger ?? 0) * index
      const shifted = keys.map((key) => [key[0] + shift, key[1], key[2]] as Key)
      const animation = el.animate(frames(shifted, this.duration, options.ease ?? EASE.ui), {
        duration: this.duration * 1000,
        fill: 'both',
      })
      animation.pause()
      this.anims.push(animation)
    })
    return this
  }

  /** Run a callback on every frame with the scene time in seconds. */
  tick(fn: (t: number) => void) {
    this.ticks.push(fn)
    return this
  }

  get time() {
    return Number(this.clock.currentTime ?? 0) / 1000
  }

  private all() {
    return [this.clock, ...this.anims]
  }

  private loop = () => {
    const t = this.time
    this.ticks.forEach((fn) => fn(t))
    if (this.playing && t < this.duration) this.raf = requestAnimationFrame(this.loop)
  }

  play() {
    if (this.playing) return
    this.playing = true
    this.all().forEach((a) => a.play())
    this.raf = requestAnimationFrame(this.loop)
  }

  pause() {
    this.playing = false
    cancelAnimationFrame(this.raf)
    this.all().forEach((a) => a.pause())
  }

  seek(t: number) {
    this.pause()
    const ms = Math.max(0, Math.min(this.duration, t)) * 1000
    this.all().forEach((a) => (a.currentTime = ms))
    this.ticks.forEach((fn) => fn(ms / 1000))
  }

  start(name: string) {
    window.__cds = { ...window.__cds, [name]: this }
    const card = this.root.closest('.project-stack-card')
    const motion = matchMedia('(prefers-reduced-motion: reduce)')
    const sync = () => {
      if (motion.matches) this.seek(this.duration)
      else if (
        !card ||
        (card.hasAttribute('data-playing') && !card.hasAttribute('data-drive-paused'))
      ) {
        this.play()
      } else this.pause()
    }
    const reset = () => {
      this.seek(0)
      sync()
    }
    const observer = new MutationObserver(sync)
    if (card) {
      observer.observe(card, {
        attributes: true,
        attributeFilter: ['data-playing', 'data-drive-paused'],
      })
    }
    motion.addEventListener('change', reset)
    this.dispose = () => {
      observer.disconnect()
      motion.removeEventListener('change', reset)
      if (window.__cds?.[name] === this) delete window.__cds[name]
    }
    reset()
  }

  destroy() {
    this.pause()
    this.dispose?.()
    this.all().forEach((a) => a.cancel())
  }
}

function frames(keys: Key[], duration: number, ease: string): Keyframe[] {
  const sorted = [...keys].sort((a, b) => a[0] - b[0])
  const names = new Set(sorted.flatMap(([, props]) => Object.keys(props)))
  let current: Props = {}
  for (const name of names) {
    const first = sorted.find(([, props]) => name in props)
    if (first) current[name] = first[1][name]
  }
  const list: Keyframe[] = [{ ...current, offset: 0, easing: 'linear' }]
  for (const [t, props, easing] of sorted) {
    current = { ...current, ...props }
    list[list.length - 1].easing = easing ?? ease
    list.push({ ...current, offset: Math.max(0, Math.min(1, t / duration)), easing: 'linear' })
  }
  list.push({ ...current, offset: 1 })
  return list
}

/** Mount a scene: build its tracks once, then follow the card's play state. */
export function useScene(name: string, duration: number, build: (tl: Timeline) => void) {
  const root = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = root.current
    if (!el) return
    const tl = new Timeline(el, duration)
    build(tl)
    tl.start(name)
    return () => tl.destroy()
    // The scene is built once per mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  return root
}

/** Fit the fixed 560 × 560 stage into whatever square the page gives it. */
export function useStageFit() {
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = box.current
    if (!el) return
    const fit = (width: number, height: number) => {
      if (width && height)
        el.style.setProperty('--cds-scale', String(Math.min(width, height) / 560))
    }
    fit(el.clientWidth, el.clientHeight)
    const observer = new ResizeObserver(([entry]) =>
      fit(entry.contentRect.width, entry.contentRect.height),
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [])
  return box
}

/** Smooth 0 → 1 progress between two times. */
export function span(t: number, a: number, b: number) {
  if (t <= a) return 0
  if (t >= b) return 1
  const x = (t - a) / (b - a)
  return x * x * (3 - 2 * x)
}

export function setText(el: Element | null | undefined, text: string) {
  if (el && el.textContent !== text) el.textContent = text
}
