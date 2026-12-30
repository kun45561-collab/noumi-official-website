'use client'

import { useEffect, useRef, useState } from 'react'

import {
  INTRO_VIDEO_DESKTOP_PATH,
  INTRO_VIDEO_MOBILE_PATH,
  INTRO_VIDEO_POSTER_PATH,
} from '@/lib/site/intro-video'

import { recoverPreview } from './HomePreview'
import { prepareNear } from './homePreviews'
import { ResponsivePicture } from './ResponsivePicture'
import './lazy-film.css'

// Red and green encode horizontal and vertical refraction. Neutral gray leaves
// the middle of the cover in place. Only the rounded rim bends the background.
const glassRim = `data:image/svg+xml,${encodeURIComponent(`
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 236 50" preserveAspectRatio="none">
    <linearGradient id="x">
      <stop stop-color="#008080"/><stop offset=".12" stop-color="#808080"/>
      <stop offset=".88" stop-color="#808080"/><stop offset="1" stop-color="#ff8080"/>
    </linearGradient>
    <linearGradient id="y" x2="0" y2="1">
      <stop stop-color="#804080"/><stop offset=".38" stop-opacity="0" stop-color="#808080"/>
      <stop offset=".62" stop-opacity="0" stop-color="#808080"/><stop offset="1" stop-color="#80c080"/>
    </linearGradient>
    <path fill="url(#x)" d="M0 0H236V50H0z"/>
    <path fill="url(#y)" d="M0 0H236V50H0z"/>
    <rect x="9" y="10" width="218" height="30" rx="15" fill="#808080"/>
  </svg>
`)}`

type LazyFilmProps = {
  ariaLabel: string
  sizes?: string
  className?: string
  glassPlayButton?: boolean
}

/**
 * Zero-byte film: no video request until the user plays or hovers the button.
 * The poster is only requested once the section approaches the viewport.
 */
export function LazyFilm({
  ariaLabel,
  sizes = '100vw',
  className,
  glassPlayButton = false,
}: LazyFilmProps) {
  const playLabel = glassPlayButton ? 'See how Noumi works' : 'Play video'
  const host = useRef<HTMLDivElement>(null)
  const video = useRef<HTMLVideoElement>(null)
  const source = useRef<string | null>(null)
  const warmed = useRef(false)
  // Let the browser discover the homepage cover without waiting for hydration.
  // Native lazy loading keeps this request out of the window load event.
  const [posterVisible, setPosterVisible] = useState(glassPlayButton)
  const [started, setStarted] = useState(false)
  const [playing, setPlaying] = useState(false)

  function reflectCover(image: HTMLImageElement) {
    host.current?.style.setProperty('--film-reflection', `url(${JSON.stringify(image.currentSrc)})`)
  }

  useEffect(() => {
    const node = host.current
    if (!node) return
    if (glassPlayButton) {
      // A server-rendered cover may already have loaded or failed before hydration.
      const cover = node.querySelector<HTMLImageElement>('.lazy-film__poster')
      if (cover?.naturalWidth) reflectCover(cover)
      else recoverPreview(cover)
      return
    }
    return prepareNear(node, 0, () => setPosterVisible(true))
  }, [glassPlayButton])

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
      navigator as Navigator & {
        connection?: { saveData?: boolean; effectiveType?: string }
      }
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
          loading={glassPlayButton ? 'lazy' : 'eager'}
          fetchPriority={glassPlayButton ? 'low' : undefined}
          onLoad={glassPlayButton ? (event) => reflectCover(event.currentTarget) : undefined}
          onError={glassPlayButton ? (event) => recoverPreview(event.currentTarget) : undefined}
        />
      ) : null}
      {!started && posterVisible ? (
        <button
          type="button"
          className={glassPlayButton ? 'lazy-film__cover-play' : 'lazy-film__play'}
          aria-label={playLabel}
          data-analytics-event="official_cta_clicked"
          data-analytics-action="play_video"
          data-analytics-cta-id="official_video_play"
          data-analytics-placement="video"
          onClick={play}
          onPointerEnter={glassPlayButton ? undefined : warm}
          onFocus={warm}
        >
          {glassPlayButton && (
            // The whole poster responds to hover. Only the center control preloads the film.
            <span className="lazy-film__glass" onPointerEnter={warm}>
              <svg viewBox="0 0 20 22" width="20" height="22" aria-hidden="true">
                <defs>
                  <filter
                    id="noumi-film-rim"
                    primitiveUnits="objectBoundingBox"
                    colorInterpolationFilters="sRGB"
                    x="0"
                    y="0"
                    width="100%"
                    height="100%"
                  >
                    <feImage href={glassRim} width="1" height="1" preserveAspectRatio="none" />
                    <feGaussianBlur stdDeviation=".009 .06" result="curve" />
                    <feDisplacementMap
                      in="SourceGraphic"
                      in2="curve"
                      scale="-.054"
                      xChannelSelector="R"
                      yChannelSelector="G"
                    />
                  </filter>
                </defs>
                <path
                  fill="currentColor"
                  d="M2 3.3C2 1.35 3.5.46 5.2 1.42l12.66 7.65c1.65 1 1.65 2.86 0 3.86L5.2 20.58C3.5 21.54 2 20.65 2 18.7Z"
                />
              </svg>
              {playLabel}
            </span>
          )}
        </button>
      ) : null}
      {!playing && !posterVisible ? (
        <div className="lazy-film__placeholder" aria-hidden="true" />
      ) : null}
    </div>
  )
}
