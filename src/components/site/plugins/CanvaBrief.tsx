'use client'

import { useEffect, useRef, useState, type ReactNode } from 'react'
import {
  ConnectedExample,
  ExampleMaterial,
  ExampleReply,
  QuestionSize,
  ReplySize,
  ToolCall,
  ToolCallSize,
} from './ConnectedExample'
import './CanvaBrief.css'

const sample = '/assets/plugins/examples/AsterVale-'
const deck = '/assets/se-use-cases/files/AsterVale_Evaluation_Brief.pdf'
const thumbnail = (page: number) =>
  '/assets/se-use-cases/assets/previews/evaluation/new-slide-' +
  String(page).padStart(2, '0') +
  '.jpg'

// The costs on page 8 are seats, support, implementation and internal effort.
const total = 64800 + 4800 + 9600 + 31620
const budget = 125000
const dollars = (amount: number) => '$' + amount.toLocaleString('en-US')
const remaining = dollars(budget - total)
const slides = [
  {
    kind: 'kickoff',
    material: 'AsterVale kickoff deck',
    label: 'Create a kickoff deck',
    summary: 'Turn meeting notes into slides for the client.',
    prompt: 'Can you turn my AsterVale kickoff notes into three slides in Canva?',
    working: 'Creating slides in Canva…',
    complete: 'Created 3 slides in Canva',
    result:
      'I made three slides covering the 816 hours of monthly prep, the pilot plan and the November 25 selection target.',
    source: sample + 'notes.pdf',
    sourceLabel: 'Read the kickoff notes',
    output: sample + 'kickoff.pdf',
    outputLabel: 'View all three kickoff slides',
  },
  {
    kind: 'budget',
    material: 'AsterVale budget review',
    label: 'Check the budget',
    summary: 'Calculate what’s left from a cost chart.',
    prompt: 'Check the AsterVale deck in Canva. How much budget do we have left?',
    working: 'Checking the Canva deck…',
    complete: 'Checked slide 8 in Canva',
    result: `You have ${remaining} left. The first-year costs total ${dollars(total)} out of ${dollars(budget)}.`,
    source: deck + '#page=8',
    sourceLabel: 'View the original cost chart on page 8',
    output: sample + 'budget-brief.pdf',
    outputLabel: 'View the budget breakdown',
  },
  {
    kind: 'export',
    material: 'AsterVale export selection',
    label: 'Export a client PDF',
    summary: 'Keep the solution and rollout. Leave out pricing.',
    prompt: 'Can you save just the solution and rollout slides from Canva as a PDF?',
    working: 'Exporting from Canva…',
    complete: 'Exported 2 slides from Canva',
    result: 'I saved slides 4 and 9 as a separate PDF. It’s ready to share without pricing.',
    source: deck,
    sourceLabel: 'View all 10 slides in the original presentation',
    output: sample + 'client.pdf',
    outputLabel: 'View the two exported slides',
  },
] as const

function Kickoff() {
  return (
    <span className="cv-stack">
      <img
        data-motion
        className="cv-notes"
        src={sample + 'notes-1.png'}
        width={1280}
        height={720}
        alt="AsterVale kickoff meeting notes"
      />
      {[3, 2, 1].map((page) => (
        <img
          data-motion
          key={page}
          className={'cv-sheet cv-sheet-' + page}
          src={sample + 'kickoff-' + page + '.png'}
          width={1280}
          height={720}
          alt={'AsterVale kickoff presentation, slide ' + page}
        />
      ))}
    </span>
  )
}

function Budget() {
  const chart = sample + 'budget-brief.png'
  return (
    <span className="cv-page">
      <img
        className="cv-origin"
        src={sample + 'slide-8.png'}
        data-motion
        width="2400"
        height="1350"
        alt="AsterVale first-year costs on slide 8 of the evaluation brief"
      />
      <span className="cv-proof" data-motion>
        <img width="1680" height="945" alt="" src={chart} />
        <span className="cv-headline" data-motion />
      </span>
      <img
        className="cv-chart"
        data-motion
        src={chart}
        width="1680"
        height="945"
        alt={remaining + ' left from the $125,000 budget after first-year costs'}
      />
    </span>
  )
}

function ExportSelection() {
  return (
    <span className="cv-sort">
      {Array.from({ length: 10 }, (_, i) => {
        const page = i + 1
        const title = page === 4 ? 'Solution' : page === 9 ? 'Rollout' : null
        return (
          <span key={page} className="cv-tile" data-picked={Boolean(title)} data-motion>
            <img
              src={thumbnail(page)}
              alt={title ? title + ', slide ' + page : ''}
              width={1280}
              height={720}
            />
            {title && (
              <span data-motion>
                <small>Slide {page}</small>
                {title}
              </span>
            )}
          </span>
        )
      })}
    </span>
  )
}

export function CanvaBrief() {
  return (
    <ConnectedExample app="Canva" prompts={slides}>
      {(slide, question) => <CanvaScene slide={slide} question={question} />}
    </ConnectedExample>
  )
}

// Each new example owns its playback clock. Wait for the mounted previews
// to decode so that a slow response can't leave a hole in the animation.
function CanvaScene({ slide, question }: { slide: (typeof slides)[number]; question: ReactNode }) {
  const images = useRef<HTMLSpanElement>(null)
  const [status, setStatus] = useState<'loading' | 'ready' | 'unavailable'>('loading')
  useEffect(() => {
    const node = images.current
    if (!node) return
    let current = true
    const settle = (state: 'ready' | 'unavailable') => {
      if (current) setStatus(state)
    }
    Promise.all(Array.from(node.querySelectorAll('img'), (img) => img.decode())).then(
      () => settle('ready'),
      () => settle('unavailable'),
    )
    return () => {
      current = false
    }
  }, [])
  return (
    <div
      className="cv-scene"
      data-kind={slide.kind}
      data-source={status}
      data-waiting={status === 'loading'}
    >
      <div className="cv-thread">
        <div className="cv-exchange">
          {question}
          <a
            className="cv-source"
            href={slide.source}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={slide.complete + '. ' + slide.sourceLabel + ' (PDF, new tab)'}
            title={slide.sourceLabel}
            data-motion
          >
            <ToolCall app="Canva" working={slide.working} complete={slide.complete} />
          </a>
          <ExampleReply
            text={slide.result}
            emphasis={slide.kind === 'budget' ? remaining : undefined}
          />
        </div>
        {slides.map(
          (other) =>
            other !== slide && (
              <div key={other.kind} className="cv-exchange" aria-hidden="true">
                <QuestionSize text={other.prompt} />
                <div className="cv-source-size">
                  <ToolCallSize working={other.working} complete={other.complete} />
                </div>
                <ReplySize
                  text={other.result}
                  emphasis={other.kind === 'budget' ? remaining : undefined}
                />
              </div>
            ),
        )}
      </div>
      <a
        className="cv-output cv-canvas-link"
        href={slide.output}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={slide.outputLabel + ' (PDF, new tab)'}
      >
        <ExampleMaterial app="Canva" title={slide.material} />
        <span className="cv-canvas" ref={images} aria-hidden="true">
          {status === 'unavailable' ? (
            <span className="cv-fallback">Preview unavailable</span>
          ) : slide.kind === 'kickoff' ? (
            <Kickoff />
          ) : slide.kind === 'budget' ? (
            <Budget />
          ) : (
            <ExportSelection />
          )}
        </span>
      </a>
    </div>
  )
}
