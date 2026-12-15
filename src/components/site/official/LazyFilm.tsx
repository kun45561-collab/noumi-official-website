'use client'

import { useEffect, useRef, useState } from 'react'

import {
  INTRO_VIDEO_DESKTOP_PATH,
  INTRO_VIDEO_MOBILE_PATH,
  INTRO_VIDEO_POSTER_PATH,
} from '@/lib/site/intro-video'

import { ResponsivePicture } from './ResponsivePicture'
import './lazy-film.css'

type LazyFilmProps = {
  ariaLabel: string
  sizes?: string
  className?: string
}

/**
 * Zero-byte film: no video request until the user plays or hovers the button.
 * The poster is only requested once the section approaches the viewport.
 */
export function LazyFilm({ ariaLabel, sizes = '100vw', className }: LazyFilmProps) {
  const host = useRef<HTMLDivElement>(null)
  const video = useRef<HTMLVideoElement>(null)
  const source = useRef<string | null>(null)
  const warmed = useRef(false)
  const [posterVisible, setPosterVisible] = useState(false)
  const [started, setStarted] = useState(false)
  const [playing, setPlaying] = useState(false)

  useEffect(() => {
    const node = host.current
    if (!node) return
    if (!('IntersectionObserver' in window)) {
      setPosterVisible(true)
      return
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setPosterVisible(true)
          observer.disconnect()
        }
      },
      { rootMargin: '0px' },
    )
    observer.observe(node)
    return () => observer.disconnect()
  }, [])

  function videoSource() {
    if (!source.current) {
      source.current = window.matchMedia('(max-width: 900px)').matches
        ? INTRO_VIDEO_MOBILE_PATH
        : INTRO_VIDEO_DESKTOP_PATH
    }
    return source.current
  }

  function warm() {
    const node = video.current
    if (!node || warmed.current || started) return
    const connection = (
      navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }
    ).connection
    if (connection?.saveData || /(^|-)2g$|(^|-)3g$/.test(connection?.effectiveType ?? '')) return
    warmed.current = true
    node.src = videoSource()
    node.preload = 'auto'
    node.load()
  }

  async function play() {
    const node = video.current
    if (!node) return
    if (!node.src) node.src = videoSource()
    node.preload = 'auto'
    setStarted(true)
    try {
      await node.play()
      node.focus({ preventScroll: true })
    } catch {
      // Keep the poster/button available for another attempt.
      setStarted(false)
    }
  }

  return (
    <div
      className={`lazy-film${started ? ' is-started' : ''}${className ? ` ${className}` : ''}`}
      ref={host}
    >
      <video
        ref={video}
        aria-label={ariaLabel}
        controls={started}
        playsInline
        preload="none"
        tabIndex={-1}
        onPlaying={() => {
          setStarted(true)
          setPlaying(true)
        }}
      />
      {!playing && posterVisible ? (
        <ResponsivePicture
          src={INTRO_VIDEO_POSTER_PATH}
          alt="Noumi requirements matrix showing which requirements are met, need configuration or have gaps"
          sizes={sizes}
          className="lazy-film__poster"
          loading="eager"
        />
      ) : null}
      {!started && posterVisible ? (
        <button
          type="button"
          className="lazy-film__play"
          aria-label="Play video"
          data-analytics-event="official_cta_clicked"
          data-analytics-action="play_video"
          data-analytics-cta-id="official_video_play"
          data-analytics-placement="video"
          onClick={play}
          onPointerEnter={warm}
          onFocus={warm}
        />
      ) : null}
      {!playing && !posterVisible ? (
        <div className="lazy-film__placeholder" aria-hidden="true" />
      ) : null}
    </div>
  )
}
