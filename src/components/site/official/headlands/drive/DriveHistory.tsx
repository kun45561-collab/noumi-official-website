'use client'

import { EASE, type Timeline, useScene } from './timeline'
import { Cursor, FileIcon, Stage, appear, asset, driveCursor } from './shared'

const DURATION = 15
const REVIEW = 2.22
const REVISION = 4.96
const MAIL = 8.08

// The project history uses the version numbers from the original drive demo.
// Only the versions that changed AV-040 are opened.
const versions = [
  ['1.4', '09:40', 'Final review'],
  ['1.3', 'Oct 26', 'References'],
  ['1.2', 'Oct 25', '24h alert added'],
  ['1.1', 'Oct 22', 'Security review'],
  ['1.0', 'Oct 16', 'First draft'],
] as const

// Positions within the 306 x 442 Word export. Leave the surrounding text intact.
const pages = [
  {
    id: '10',
    marks: [
      [102, 128, 56],
      [2, 174, 73],
    ],
  },
  { id: '11', marks: [[102, 128, 128]] },
  {
    id: '12',
    marks: [
      [76, 151, 219],
      [2, 174, 112],
    ],
  },
]

function build(tl: Timeline) {
  driveCursor(
    tl,
    'hist',
    [
      [0.85, 515, 478],
      [1.36, 482, 457],
      [REVIEW - 0.18, 452, 386],
      [REVIEW + 0.1, 452, 386],
      [2.75, 511, 396],
      [3.95, 506, 392],
      [REVISION - 0.2, 449, 296],
      [REVISION + 0.1, 449, 296],
      [5.45, 510, 305],
      [7.05, 510, 305],
      [MAIL - 0.2, 465, 336],
      [MAIL + 0.1, 465, 336],
      [MAIL + 0.52, 538, 315],
    ],
    [REVIEW, REVISION, MAIL],
  )

  tl.add('.trace-selection', [
    [REVIEW, { translate: '0 400%' }],
    [REVIEW + 0.27, { translate: '0 300%' }, EASE.move],
    [REVISION, { translate: '0 300%' }],
    [REVISION + 0.27, { translate: '0 200%' }, EASE.move],
  ])
  tl.add('.trace-version-list', [
    [REVIEW, { translate: '0 0%' }],
    [REVIEW + 0.22, { translate: '0 -100%' }],
    [REVISION, { translate: '0 -100%' }],
    [REVISION + 0.22, { translate: '0 -200%' }],
  ])

  // The paragraphs above and below the answer align across all three files.
  // Reveal a whole Word line at a time, with no overlapping glyphs.
  ;[REVIEW, REVISION].forEach((t, i) => {
    tl.add('.trace-record-' + pages[i + 1].id, [
      [t, { clipPath: 'inset(125px 0 317px)' }],
      [t + 0.3, { clipPath: 'inset(125px 0 173px)' }, 'steps(6, end)'],
    ])
  })
  pages.forEach(({ id }, i) => {
    const t = [0.24, REVIEW + 0.34, REVISION + 0.34][i]
    tl.add(
      '.trace-record-' + id + ' .trace-mark',
      [
        [t, { clipPath: 'inset(0 100% 0 0)' }],
        [t + 0.35, { clipPath: 'inset(0 0% 0 0)' }],
      ],
      { stagger: 0.19 },
    )
  })
  appear(tl, '.trace-citation', REVISION + 0.91, undefined, 3)
  tl.add('.trace-citation', [
    [7.43, { color: '#2b62ab' }],
    [7.73, { color: '#0d4296' }],
  ])
  tl.add('.trace-versions', [
    [MAIL, { translate: '0% 0' }],
    [MAIL + 0.45, { translate: '100% 0' }, EASE.move],
  ])
  tl.add('.trace-paper', [
    [MAIL, { right: '186px' }],
    [MAIL + 0.48, { right: '8px' }, EASE.move],
  ])
  // Swap between two print widths of the same passage, without scaling the type down.
  tl.add('.trace-portrait', [
    [MAIL + 0.1, { opacity: 1 }],
    [MAIL + 0.26, { opacity: 0 }],
  ])
  appear(tl, '.trace-wide', MAIL + 0.26, undefined, 0)
  tl.add('.trace-mail', [
    [MAIL + 0.38, { translate: '0 110%' }],
    [MAIL + 0.98, { translate: '0 0%' }, EASE.out],
  ])
  tl.add('.trace-mail mark', [
    [MAIL + 1.34, { backgroundColor: 'transparent' }],
    [MAIL + 1.83, { backgroundColor: '#ffecad' }],
  ])
}

function Envelope() {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      aria-hidden="true"
    >
      <rect x="1.5" y="3.6" width="17" height="12.8" rx="2.2" />
      <path d="m2.4 5 6.4 5.2a2 2 0 0 0 2.4 0L17.6 5" />
    </svg>
  )
}

function VersionHistory() {
  return (
    <div className="trace-versions">
      <div className="trace-heading">
        <svg
          width="19"
          height="19"
          viewBox="0 0 20 20"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M2.4 6.8a8 8 0 1 1 .1 6.4M2.4 2.3v4.6h4.4M10 5.5V10l3 1.8" />
        </svg>
        Versions
      </div>
      <div className="trace-list">
        <div className="trace-selection" />
        {versions.map(([id, date, title]) => (
          <div className="trace-row" key={id}>
            <div className="trace-row-head">
              <b>v{id}</b>
              <span>{date}</span>
            </div>
            <div>{title}</div>
            {id === '1.2' && (
              <span className="trace-citation">
                <Envelope />
                Leila Tan
              </span>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}

function WordPage() {
  return (
    <div className="trace-paper">
      <div className="trace-portrait">
        {pages.map(({ id, marks }) => (
          <div key={id} className={'trace-record trace-record-' + id}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={asset('record-' + id)} width="306" height="442" alt="" draggable={false} />
            {marks.map(([left, top, width]) => (
              <span className="trace-mark" key={top} style={{ left, top, width }} />
            ))}
          </div>
        ))}
      </div>
      <div className="trace-wide">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={asset('trace-v11')} width="1536" height="1236" alt="" draggable={false} />
        <span className="trace-mark trace-alert" />
        <span className="trace-mark trace-hours" />
      </div>
    </div>
  )
}

function Message() {
  return (
    <div className="trace-mail">
      <div className="trace-subject">
        <svg aria-hidden="true" width="21" height="16" viewBox="0 0 48 36">
          <path fill="#4285f4" d="M3.3 36h7.6V17.5L0 9.3v23.4C0 34.5 1.5 36 3.3 36z" />
          <path fill="#34a853" d="M37.1 36h7.6c1.8 0 3.3-1.5 3.3-3.3V9.3l-10.9 8.2z" />
          <path fill="#fbbc04" d="M37.1 3.3v14.2L48 9.3V4.9c0-4-4.6-6.3-7.8-3.9z" />
          <path fill="#ea4335" d="M10.9 17.5V3.3L24 13.1l13.1-9.8v14.2L24 27.3z" />
          <path fill="#c5221f" d="M0 4.9v4.4l10.9 8.2V3.3L7.8 1C4.6-1.4 0 .9 0 4.9z" />
        </svg>
        <strong>
          RE: <span>AV-RFP-2026-17 </span>AV-040 incident notification
        </strong>
        <span className="trace-inbox">Inbox</span>
      </div>
      <div className="trace-from">
        <b>Leila Tan</b>
        <span className="trace-company">AsterVale Advisory</span>
        <time dateTime="2026-10-24T09:41">Oct 24, 9:41 AM</time>
        <svg width="19" height="19" viewBox="0 0 24 24" aria-hidden="true" fill="currentColor">
          <path d="M10 5 2 12l8 7v-4.3c5.8 0 9.1 1.6 11.5 5.1C20.5 13 17 9.6 10 9.3z" />
        </svg>
        <svg width="9" height="18" viewBox="0 0 10 20" aria-hidden="true" fill="currentColor">
          <circle cx="5" cy="4" r="1.6" />
          <circle cx="5" cy="10" r="1.6" />
          <circle cx="5" cy="16" r="1.6" />
        </svg>
      </div>
      <div className="trace-to">
        to Alex, Priya
        <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true" fill="currentColor">
          <path d="M2 4h8L6 8z" />
        </svg>
      </div>
      <p className="trace-greeting">Hi Alex,</p>
      <p>
        On AV-040, our Security team can accept notification within{' '}
        <span className="trace-unit">48 hours</span> after customer-data involvement is confirmed,
        provided you send an{' '}
        <mark>
          initial alert within <span className="trace-unit">24 hours of awareness</span>
        </mark>
        .
      </p>
    </div>
  )
}

export function DriveHistory() {
  const root = useScene('history', DURATION, build)
  return (
    <Stage scene="history">
      <div
        className="win"
        ref={root}
        role="img"
        aria-label="RFP Response, page 15. Five versions are listed. The first draft says 48 hours. A security review flags a gap in v1.1. Version 1.2 adds an initial alert within 24 hours of awareness, as requested in Leila Tan’s October 24 email. The 48-hour notice still runs from confirmation that customer data is involved."
      >
        <div className="win-bar">
          <div className="crumbs">
            <FileIcon kind="docx" size={20} />
            <strong>RFP Response.docx</strong>
            <div className="trace-version">
              <div className="trace-version-list">
                {pages.map(({ id }) => (
                  <div key={id}>v1.{id[1]}</div>
                ))}
              </div>
            </div>
          </div>
          <span className="trace-page-number">Page 15 of 51</span>
        </div>
        <WordPage />
        <VersionHistory />
        <Message />
        <Cursor id="hist" />
      </div>
    </Stage>
  )
}

DriveHistory.duration = DURATION * 1000
DriveHistory.previews = [...pages.map(({ id }) => asset('record-' + id)), asset('trace-v11')]
