import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { LazyFilm } from '@/components/site/official/LazyFilm'
import { OfficialIntroVideo } from '@/components/site/official/OfficialIntroVideo'
import { INTRO_VIDEO_DESKTOP_PATH, INTRO_VIDEO_MOBILE_PATH } from '@/lib/site/intro-video'

describe('Homepage introduction video', () => {
  beforeEach(() => {
    vi.stubGlobal('matchMedia', () => ({ matches: false }))
    vi.spyOn(HTMLMediaElement.prototype, 'load').mockImplementation(() => {})
    vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue()
  })

  afterEach(() => {
    cleanup()
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
  })

  it('keeps the delivery headline as accessible text with two emphasized phrases', () => {
    render(<OfficialIntroVideo />)
    const title = screen.getByRole('heading', {
      level: 2,
      name: 'From discovery to delivery, Noumi brings expert execution and proactive guidance.',
    })
    expect(Array.from(title.querySelectorAll('strong'), (el) => el.textContent)).toEqual([
      'expert execution',
      'proactive guidance.',
    ])
  })

  it('uses the homepage label and warms only on direct intent', () => {
    const { container } = render(<OfficialIntroVideo />)
    const video = container.querySelector('video')!
    const button = screen.getByRole('button', { name: 'See how Noumi works' })
    const pill = screen.getByText('See how Noumi works')
    expect(pill.parentElement).toBe(button)
    expect(pill.querySelector('canvas')).toBeNull()
    expect(pill.querySelector('svg')?.getAttribute('aria-hidden')).toBe('true')
    expect(button.dataset.analyticsCtaId).toBe('official_video_play')
    expect(video.preload).toBe('none')
    fireEvent.pointerOver(button)
    expect(video.getAttribute('src')).toBeNull()
    fireEvent.pointerOver(pill)
    expect(video.getAttribute('src')).toBe(INTRO_VIDEO_DESKTOP_PATH)
    fireEvent.focus(button)
    expect(video.load).toHaveBeenCalledTimes(1)
    expect(video.play).not.toHaveBeenCalled()
  })

  it('shares one poster between the cover and the glass without loading a second image', async () => {
    const { container } = render(<OfficialIntroVideo />)
    const cover = screen.getByRole('button', { name: 'See how Noumi works' })
    expect(container.querySelectorAll('img')).toHaveLength(1)
    expect(cover.querySelector('img, canvas, video')).toBeNull()
    const poster = container.querySelector('img')!
    expect(poster.getAttribute('loading')).toBe('lazy')
    expect(poster.getAttribute('fetchpriority')).toBe('low')
    const film = container.querySelector<HTMLElement>('.lazy-film')!
    const sources = Array.from(film.querySelectorAll('source'))
    expect(sources.length).toBeGreaterThan(0)
    for (const source of sources) expect(source.sizes).toContain('928px')
    const src = 'https://example.com/intro/cover-928.avif'
    Object.defineProperty(poster, 'currentSrc', { value: src })
    fireEvent.load(poster)
    expect(film.style.getPropertyValue('--film-reflection')).toContain(src)
    expect(container.querySelector('video')?.getAttribute('src')).toBeNull()
    fireEvent.click(cover)
    await waitFor(() => expect(screen.queryByRole('button')).toBeNull())
    fireEvent.playing(container.querySelector('video')!)
    expect(container.querySelector('img')).toBeNull()
  })

  it('keeps native controls and inline playback on a phone', async () => {
    vi.stubGlobal('matchMedia', () => ({ matches: true }))
    const { container } = render(<OfficialIntroVideo />)
    const video = container.querySelector('video')!
    fireEvent.click(screen.getByText('See how Noumi works'))
    expect(video.getAttribute('src')).toBe(INTRO_VIDEO_MOBILE_PATH)
    await waitFor(() => expect(document.activeElement).toBe(video))
    expect(video.play).toHaveBeenCalledTimes(1)
    expect(video.playsInline).toBe(true)
    expect(video.controls).toBe(true)
    expect(screen.queryByRole('button')).toBeNull()
    expect(container.querySelector('canvas')).toBeNull()
    fireEvent.playing(video)
    expect(container.querySelector('img')).toBeNull()
  })

  it('puts the play control back if the browser blocks playback', async () => {
    vi.mocked(HTMLMediaElement.prototype.play).mockRejectedValueOnce(new Error('Playback blocked'))
    const { container } = render(<OfficialIntroVideo />)
    fireEvent.click(screen.getByRole('button'))
    expect(await screen.findByRole('button', { name: 'See how Noumi works' })).toBeTruthy()
    expect(container.querySelector('video')!.controls).toBe(false)
  })

  it('leaves other placements with the original icon-only control', () => {
    render(<LazyFilm ariaLabel="Use cases" />)
    expect(screen.getByRole('img', { name: /^Noumi requirements matrix/ })).toBeTruthy()
    const play = screen.getByRole('button', { name: 'Play video' })
    expect(play.classList.contains('lazy-film__play')).toBe(true)
    expect(play.textContent).toBe('')
    expect(play.querySelector('canvas')).toBeNull()
    fireEvent.pointerOver(play)
    expect(HTMLMediaElement.prototype.load).toHaveBeenCalledTimes(1)
  })
})
