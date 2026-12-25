'use client'

import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { CheckIcon, CopyIcon, PluginBrandLogo } from './PluginIcons'
import { copyPluginText } from './copyPluginText'
import './ConnectedExample.css'

type Playback = 'ready' | 'playing' | 'paused' | 'done'
type Prompt = { label: string; summary: string; prompt: string; result: string }

export function ToolCall({
  app,
  working,
  complete,
}: {
  app: string
  working: string
  complete: string
}) {
  return (
    <div className="ce-tool">
      <PluginBrandLogo name={app} className="ce-icon" />
      <span className="ce-working" data-motion aria-hidden="true">
        {working}
      </span>
      <span className="ce-complete" data-motion>
        {complete}
      </span>
    </div>
  )
}

// Keep line breaks fixed as the reply streams in. Each word finishes on the
// same playback clock as the example, including when paused or restarted.
export function ExampleReply({
  text,
  emphasis,
  start = 0.66,
}: {
  text: string
  emphasis?: string
  start?: number
}) {
  const words = text.split(' ')
  return (
    <p className="ce-reply">
      {words.map((word, index) => {
        const end = start + ((0.95 - start) * index) / Math.max(1, words.length - 1)
        return (
          <span
            key={index}
            data-motion
            style={{ animationDuration: 'calc(var(--duration) * ' + end + ')' }}
          >
            {word === emphasis ? <strong>{word}</strong> : word}
            {index < words.length - 1 ? ' ' : ''}
          </span>
        )
      })}
    </p>
  )
}

// These elements only take part in layout. They have no controls or timeline.
export function QuestionSize({ text }: { text: string }) {
  return (
    <div className="ce-question-size">
      <p>{text}</p>
      <span />
    </div>
  )
}

export function ReplySize({ text, emphasis }: { text: string; emphasis?: string }) {
  const index = emphasis ? text.indexOf(emphasis) : -1
  return (
    <p className="ce-reply-size">
      {index >= 0 && emphasis ? (
        <>
          {text.slice(0, index)}
          <strong>{emphasis}</strong>
          {text.slice(index + emphasis.length)}
        </>
      ) : (
        text
      )}
    </p>
  )
}

export function ToolCallSize({ working, complete }: { working: string; complete: string }) {
  return (
    <div className="ce-tool-size">
      <span />
      <span>{working}</span>
      <span>{complete}</span>
    </div>
  )
}

export function ExampleMaterial({ app, title }: { app: string; title?: string }) {
  return (
    <span className="ce-material">
      <PluginBrandLogo name={app} className="ce-material-icon" />
      <span className="ce-material-app">{app}</span>
      {title && <span className="ce-material-title">{title}</span>}
    </span>
  )
}

export function ExampleBrand() {
  return (
    <div className="ce-top">
      <img src="/noumi.svg" width="26" height="26" alt="" /> Noumi
    </div>
  )
}

export function ConnectedExample<T extends Prompt>({
  app,
  prompts,
  workspace = false,
  children,
}: {
  app: string
  prompts: readonly T[]
  workspace?: boolean
  children: (item: T, question: ReactNode, index: number) => ReactNode
}) {
  const [index, setIndex] = useState(0)
  const [run, setRun] = useState(0)
  const [state, setState] = useState<Playback>('ready')
  const [copied, setCopied] = useState<number | null>(null)
  const stage = useRef<HTMLDivElement>(null)
  const panelId = useId()
  const active = prompts[index]

  // The server view and reduced-motion view both show the finished work.
  useEffect(() => {
    const node = stage.current
    if (!node) return
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    const stop = () => {
      if (motion.matches) setState('done')
    }
    motion.addEventListener('change', stop)
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && entry.intersectionRatio >= 0.35) {
          observer.disconnect()
          setState((current) => (current === 'ready' && !motion.matches ? 'playing' : current))
        }
      },
      { threshold: 0.35 },
    )
    observer.observe(node)
    return () => {
      observer.disconnect()
      motion.removeEventListener('change', stop)
    }
  }, [])

  useEffect(() => {
    if (copied === null) return
    const timeout = window.setTimeout(() => setCopied(null), 1800)
    return () => window.clearTimeout(timeout)
  }, [copied])

  function choose(next: number) {
    setCopied(null)
    setIndex(next)
    setRun((n) => n + 1)
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    setState(reduced ? 'done' : 'playing')
    const node = stage.current
    if (node && node.getBoundingClientRect().top < 68) {
      node.scrollIntoView({ block: 'start', behavior: reduced ? 'instant' : 'smooth' })
    }
  }

  const playing = state === 'playing'
  const paused = state === 'paused'
  const control = playing ? 'Pause' : 'Resume'

  const question = (
    <div className="ce-question">
      <p data-motion>{active.prompt}</p>
      <button
        type="button"
        className="ce-copy"
        aria-label={copied === index ? 'Copied' : 'Copy prompt'}
        title="Copy prompt"
        onClick={async () =>
          setCopied((await copyPluginText(active.prompt, 'demo_prompt', index)) ? index : -1)
        }
      >
        {copied === index ? <CheckIcon size={17} /> : <CopyIcon size={17} />}
      </button>
    </div>
  )

  return (
    <section
      className={workspace ? 'ce ce-workspace' : 'ce'}
      data-playback={state}
      aria-label={app + ' example prompts'}
    >
      <div className="ce-guide">
        <div className="ce-heading">
          <h2>Examples</h2>
          {(playing || paused) && (
            <button
              type="button"
              className="ce-toggle"
              aria-label={control + ' example'}
              title={control}
              data-plugin-action={playing ? 'pause_example' : 'resume_example'}
              onClick={() => setState(playing ? 'paused' : 'playing')}
            >
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                fill="none"
              >
                {playing ? (
                  <path d="M9 5v14m6-14v14" strokeWidth="3" />
                ) : (
                  <path d="M7 4 20 12 7 20Z" />
                )}
              </svg>
              <span>{control}</span>
            </button>
          )}
        </div>
        <div className="ce-topics" role="group" aria-label={'Choose a ' + app + ' example'}>
          {prompts.map((item, i) => (
            <button
              key={item.label}
              type="button"
              className="ce-prompt"
              aria-controls={panelId}
              aria-pressed={i === index}
              data-plugin-action="select_example"
              data-plugin-value={i + 1}
              onClick={() => choose(i)}
            >
              <span className="ce-order" aria-hidden="true">
                0{i + 1}
              </span>
              <span className="ce-task">
                <strong>{item.label}</strong>
                <span>{item.summary}</span>
              </span>
              <svg
                width="18"
                height="18"
                viewBox="0 0 20 20"
                stroke="currentColor"
                fill="none"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M3 10h14m-6-6 6 6-6 6" />
              </svg>
              {i === index && (
                <span
                  className="ce-progress"
                  key={run}
                  aria-hidden="true"
                  onAnimationEnd={() => setState('done')}
                />
              )}
            </button>
          ))}
        </div>
      </div>
      <div
        className="ce-frame"
        id={panelId}
        ref={stage}
        role="group"
        aria-label={active.label + ' in Noumi'}
      >
        <div className="ce-stage">
          {!workspace && <ExampleBrand />}
          <div className="ce-art" key={run}>
            {children(active, question, index)}
          </div>
        </div>
      </div>
      <span className="pl-sr-only" role="status">
        {copied === index
          ? 'Prompt copied.'
          : copied === -1
            ? 'Could not copy. ' + active.prompt
            : active.result}
      </span>
    </section>
  )
}
