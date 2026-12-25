'use client'

import { useEffect, useRef, useState } from 'react'
import examples from '@/lib/site/plugins-scenarios.json'

import { ScenarioArtwork, type Comparison } from './ScenarioArtwork'

import './scenario.css'

const scenes: Record<string, Comparison | typeof examples.telegram> = examples
function animateScene(root: HTMLElement) {
  const effects: Animation[] = []
  function move(
    el: Element,
    frames: Keyframe[],
    delay: number,
    duration: number,
    easing = 'cubic-bezier(.3,.05,.16,1)',
  ) {
    effects.push(el.animate(frames, { delay, duration, easing, fill: 'backwards' }))
  }
  root.querySelectorAll<HTMLElement>('[data-at]').forEach((el) => {
    const start = Number(el.dataset.at)
    const from = (frame: Keyframe, duration = 550) => move(el, [frame, {}], start, duration)
    switch (el.dataset.effect) {
      case 'trace':
        move(
          el,
          [
            { strokeDasharray: 1, strokeDashoffset: 1 },
            { strokeDasharray: 1, strokeDashoffset: 0 },
          ],
          start,
          780,
        )
        break
      case 'read':
        from({ backgroundSize: '0% 100%' }, 640)
        break
      case 'focus':
        from({ opacity: 0 }, 360)
        break
      case 'grow':
        from({ transform: 'scaleX(0)' }, 880)
        break
      case 'extract':
        from({ opacity: 0, clipPath: 'inset(0 100% 0 0)' }, 720)
        break
      case 'shift':
        from({ transform: 'translateX(-200%)', backgroundColor: '#a4a8c1' }, 1000)
        break
      case 'strike':
        from({ textDecorationColor: 'transparent' }, 400)
        break
      default:
        from({ opacity: 0, transform: 'translateY(6px)' }, 520)
    }
  })
  return effects
}

function WorkExample({ scene, name, slug }: { scene: Comparison; name: string; slug: string }) {
  const stage = useRef<HTMLDivElement>(null)
  const animations = useRef<Animation[]>([])
  const [state, setState] = useState<'ready' | 'playing' | 'paused' | 'done'>('ready')
  const started = useRef(false)

  function play() {
    const root = stage.current
    if (!root) return
    started.current = true
    const effects = animateScene(root)
    animations.current = effects
    setState('playing')
    void Promise.all(effects.map((a) => a.finished))
      .then(() => {
        animations.current = []
        setState('done')
      })
      .catch(() => {
        /* Unmounted during playback. */
      })
  }

  useEffect(() => {
    const root = stage.current
    if (!root || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.intersectionRatio >= 0.55 && !started.current) {
          observer.disconnect()
          play()
        }
      },
      { threshold: 0.55 },
    )
    observer.observe(root)
    return () => observer.disconnect()
  }, [])
  useEffect(
    () => () => {
      animations.current.forEach((effect) => effect.cancel())
    },
    [],
  )

  function toggle() {
    if (state === 'playing') {
      animations.current.forEach((effect) => {
        if (effect.playState === 'running') effect.pause()
      })
      setState('paused')
    } else if (state === 'paused') {
      animations.current.forEach((effect) => {
        if (effect.playState === 'paused') effect.play()
      })
      setState('playing')
    } else play()
  }

  return (
    <figure className="pl-example" data-source={slug} aria-label={name + ' example'}>
      <figcaption>
        <img src="/noumi.svg" alt="" width={28} height={28} />
        <span>{scene.caption}</span>
        <button
          type="button"
          aria-label={
            (state === 'playing'
              ? 'Pause'
              : state === 'paused'
                ? 'Resume'
                : state === 'done'
                  ? 'Replay'
                  : 'Play') + ' example'
          }
          data-plugin-action={
            {
              ready: 'play_example',
              playing: 'pause_example',
              paused: 'resume_example',
              done: 'replay_example',
            }[state]
          }
          onClick={toggle}
          className="pl-example-control"
        >
          <svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true">
            {state === 'playing' ? (
              <path fill="currentColor" d="M5 3h3v14H5zM12 3h3v14h-3z" />
            ) : state === 'done' ? (
              <path
                d="M3 3v5h5M3 8a7.3 7.3 0 1 1 .7 5.7"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            ) : (
              <path fill="currentColor" d="M5 2.6 17 10 5 17.4z" />
            )}
          </svg>
          {state === 'playing'
            ? 'Pause'
            : state === 'paused'
              ? 'Resume'
              : state === 'done'
                ? 'Replay'
                : 'Play'}
          <span> example</span>
        </button>
      </figcaption>
      <div className="pl-example-paper" ref={stage}>
        <ScenarioArtwork slug={slug} name={name} scene={scene} />
      </div>
    </figure>
  )
}

export function ConnectorScenarioStage({ slug, name }: { slug: string; name: string }) {
  const scene = scenes[slug]
  if (!scene) return null
  if ('videoSrc' in scene)
    return (
      <figure className="pl-example pl-film">
        <video
          controls
          playsInline
          preload="metadata"
          poster={scene.posterSrc}
          src={scene.videoSrc}
          aria-label="Telegram product demonstration"
        />
        <figcaption>
          Ask Noumi for a client brief on Telegram and open the documents from the conversation.
        </figcaption>
      </figure>
    )
  return <WorkExample key={slug} name={name} slug={slug} scene={scene} />
}
