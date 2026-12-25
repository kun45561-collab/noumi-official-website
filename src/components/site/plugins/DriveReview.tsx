'use client'

import Image from 'next/image'
import { useRef, useEffect, useState, type ReactNode } from 'react'

import {
  ConnectedExample,
  ExampleReply,
  QuestionSize,
  ReplySize,
  ToolCall,
  ToolCallSize,
} from './ConnectedExample'
import './DriveReview.css'

type Source = {
  page: number
  value: string
  before: string
  context: string
  // Highlight boxes in PDF coordinates, as percentages of the rendered page.
  marks: readonly (readonly [number, number, number, number])[]
}

type Review = {
  label: string
  summary: string
  prompt: string
  result: string
  sources: readonly [Source, Source]
}

// Rendered from /compare-pages/assets/v3-project/addendum-01.pdf (Q18, Q11, Q14)
// and /compare-pages/assets/v3-proof/AsterVale_RFP_Response_v1.3.pdf.
const documents = [
  { name: 'Client addendum', file: 'buyer', pages: 6 },
  { name: 'Our proposal', file: 'bid', pages: 51 },
] as const

const checks: Review[] = [
  {
    label: 'Check payment terms',
    summary: 'Compare our offer with the client’s latest terms.',
    prompt: 'Do our payment terms match AsterVale’s addendum in Drive?',
    result: 'No. AsterVale wants 60 days to pay. Our proposal gives them 30.',
    sources: [
      {
        page: 4,
        before: 'The customer draft remains',
        value: '60 days',
        context: ' after a correct invoice.',
        marks: [[50.66, 41.39, 5.88, 1.19]],
      },
      {
        page: 48,
        before: 'Customer shall pay undisputed invoices within',
        value: '30 days',
        context: ' after receipt.',
        marks: [[63.09, 66.32, 6.17, 1.39]],
      },
    ],
  },
  {
    label: 'Verify uptime',
    summary: 'See if the bid meets the revised target.',
    prompt: 'Does the AsterVale bid meet the new uptime target?',
    result: 'Yes. Our bid meets the new 99.5% monthly uptime target.',
    sources: [
      {
        page: 3,
        before: '…monthly availability is amended to',
        value: '99.5 percent',
        context: '.',
        marks: [
          [82.4, 16.49, 3.27, 1.19],
          [10.42, 18.06, 5.63, 1.19],
        ],
      },
      {
        page: 3,
        before: 'The proposed availability target is',
        value: '99.5%',
        context: '…',
        marks: [[76.79, 61.78, 5, 1.39]],
      },
    ],
  },
  {
    label: 'Check notice periods',
    summary: 'Find out when the reporting clock starts.',
    prompt: 'Do the incident deadlines in the two files match?',
    result:
      'No. They require notice within 24 hours of awareness. We offer 48 hours from confirmation.',
    sources: [
      {
        page: 3,
        before: '…requires notice within',
        value: '24 hours',
        context: ' after awareness…',
        marks: [
          [84.08, 59.34, 1.87, 1.19],
          [10.42, 60.9, 16.62, 1.19],
        ],
      },
      {
        page: 49,
        before: '…in any event within',
        value: '48 hours',
        context: ' after confirming…',
        marks: [
          [74.34, 11.99, 11.36, 1.39],
          [10.02, 13.57, 8.12, 1.39],
        ],
      },
    ],
  },
]

function pageAsset(side: number, page: number) {
  return '/assets/plugins/drive-review/' + documents[side].file + '-' + page + '.webp'
}

function Print({
  side,
  source,
  preview = false,
}: {
  side: number
  source: Source
  preview?: boolean
}) {
  const [status, setStatus] = useState<'loading' | 'ready' | 'failed'>('loading')
  return (
    <span
      className="gd-print"
      data-waiting={preview && status === 'loading'}
      data-loaded={status === 'ready'}
      style={preview ? { transform: 'translateY(-' + source.marks[0][1] + '%)' } : undefined}
    >
      <Image
        unoptimized
        onLoad={() => setStatus('ready')}
        onError={() => setStatus('failed')}
        loading="eager"
        src={pageAsset(side, source.page)}
        width={1380}
        height={1952}
        alt={source.context + ', page ' + source.page + '. ' + source.value}
      />
      {source.marks.map(([x, y, w, h]) => (
        <span key={x} style={{ left: x + '%', top: y + '%', width: w + '%', height: h + '%' }} />
      ))}
    </span>
  )
}

const driveStatus = {
  working: 'Searching Google Drive…',
  complete: 'Compared 2 files in Google Drive',
}

function ExcerptText({ source, side, animate }: { source: Source; side: number; animate?: true }) {
  return (
    <>
      <span className="gd-cite">
        {documents[side].name} <span>p. {source.page}</span>
      </span>
      <span className="gd-quote" data-motion={animate}>
        <span>
          {source.before} <mark data-motion={animate}>{source.value}</mark>
          {source.context}
        </span>
      </span>
    </>
  )
}

function Comparison({ check, question }: { check: Review; question: ReactNode }) {
  const [page, setPage] = useState(0)
  const [zoomed, setZoomed] = useState(false)
  const sheet = useRef<HTMLButtonElement>(null)
  const toggleZoom = () => {
    setZoomed(!zoomed)
    if (!zoomed) {
      requestAnimationFrame(() =>
        sheet.current
          ?.querySelector('.gd-print > span')
          ?.scrollIntoView({ block: 'center', inline: 'center', behavior: 'instant' }),
      )
    }
  }
  const dialog = useRef<HTMLDialogElement>(null)

  const reading = check.sources[page]
  function read(side: number) {
    setPage(side)
    setZoomed(false)
    dialog.current?.showModal()
  }
  return (
    <div className="gd-scene">
      {question}
      <ToolCall app="Google Drive" {...driveStatus} />
      <div className="gd-evidence">
        {check.sources.map((source, side) => (
          <button
            type="button"
            className="gd-excerpt"
            key={documents[side].file}
            aria-haspopup="dialog"
            data-plugin-action="open_example"
            data-plugin-value={side}
            onClick={() => read(side)}
            data-motion
          >
            <span className="gd-paper" aria-hidden="true">
              <span className="gd-scroll" data-motion>
                <Print side={side} source={source} preview />
              </span>
            </span>
            <ExcerptText source={source} side={side} animate />
          </button>
        ))}
      </div>
      <ExampleReply text={check.result} />
      <dialog
        ref={dialog}
        className="gd-reader"
        aria-label={documents[page].name + ', page ' + reading.page}
        onClick={(event) => {
          if (event.target === event.currentTarget) dialog.current?.close()
        }}
      >
        <div className="gd-sheet">
          <div className="gd-tools">
            {documents[page].name} · {reading.page} / {documents[page].pages}
            <button
              type="button"
              onClick={toggleZoom}
              data-plugin-action={zoomed ? 'zoom_out' : 'zoom_in'}
              aria-label={zoomed ? 'Zoom out' : 'Zoom in'}
            >
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth="1.8"
                fill="none"
                strokeLinecap="round"
                aria-hidden="true"
              >
                <circle cx="10" cy="10" r="7" />
                <path d="M15 15l6 6M7 10h6" />
                {!zoomed && <path d="M10 7v6" />}
              </svg>
            </button>
            <button
              aria-label="Close page"
              type="button"
              onClick={() => dialog.current?.close()}
              data-plugin-action="close_example"
            >
              <svg
                width="20"
                height="20"
                viewBox="0 0 20 20"
                stroke="currentColor"
                strokeWidth="1.6"
                aria-hidden="true"
              >
                <path d="M4 4l12 12M16 4 4 16" />
              </svg>
            </button>
          </div>
          <div className="gd-viewport">
            <button
              type="button"
              aria-label={zoomed ? 'Fit to screen' : 'Zoom in on highlighted text'}
              ref={sheet}
              data-zoomed={zoomed}
              data-plugin-action={zoomed ? 'zoom_out' : 'zoom_in'}
              onClick={toggleZoom}
            >
              <Print side={page} source={reading} />
            </button>
          </div>
        </div>
      </dialog>
    </div>
  )
}

export function DriveReview() {
  useEffect(() => {
    const pages = new Set(
      checks
        .slice(1)
        .flatMap((check) => check.sources.map((source, side) => pageAsset(side, source.page))),
    )
    for (const url of pages) {
      const page = new window.Image()
      page.fetchPriority = 'low'
      page.src = url
    }
  }, [])
  return (
    <ConnectedExample app="Google Drive" prompts={checks}>
      {(check, question) => (
        <div className="gd-scenes">
          <Comparison check={check} question={question} />
          {checks.map(
            (other) =>
              other !== check && (
                <div key={other.label} className="gd-scene" aria-hidden="true">
                  <QuestionSize text={other.prompt} />
                  <ToolCallSize {...driveStatus} />
                  <div className="gd-evidence">
                    {other.sources.map((source, side) => (
                      <div className="gd-excerpt-size" key={documents[side].name}>
                        <ExcerptText source={source} side={side} />
                      </div>
                    ))}
                  </div>
                  <ReplySize text={other.result} />
                </div>
              ),
          )}
        </div>
      )}
    </ConnectedExample>
  )
}
