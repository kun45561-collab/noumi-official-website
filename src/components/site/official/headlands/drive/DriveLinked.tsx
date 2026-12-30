'use client'

import { QuoteSheet, Revision, animateQuote } from './QuoteSheet'
import { EASE, type Timeline, useScene } from './timeline'
import { Check, Cursor, FileIcon, Stage, asset, driveCursor } from './shared'

const DURATION = 11
const SCAN = 2.56
const OPEN = 4.18
const UPDATE = 6.94
const project = [
  'rfp',
  'qa',
  'specs',
  'quote',
  'msa',
  'response',
  'matrix',
  'roi',
  'agenda',
  'clause',
  'map2',
  'shot1',
  'deck',
  'bid',
  'draft',
]
const files = [
  {
    kind: 'xlsx',
    name: 'Quote AV-Q-2026-041.xlsx',
    where: 'Cell B6',
    art: 'quote',
    top: 51,
    height: 180,
  },
  {
    kind: 'docx',
    name: 'RFP Response.docx',
    where: 'Page 18',
    art: 'response',
    top: 241,
    height: 161,
  },
  { kind: 'pptx', name: 'Presentation.pptx', where: 'Slide 4', art: 'deck', top: 412, height: 110 },
] as const

function build(tl: Timeline) {
  const accept = SCAN - 0.16
  driveCursor(
    tl,
    'link',
    [
      [1.1, 445, 177],
      [2.19, 203, 184],
      [accept + 0.17, 203, 184],
      [2.94, 308, 203],
    ],
    [accept],
  )
  tl.add('.lk-order', [
    [0.18, { backgroundColor: 'transparent' }],
    [0.65, { backgroundColor: '#cff4dc' }],
  ])
  tl.add('.lk-update', [
    [accept - 0.08, { scale: 1 }],
    [accept, { scale: 0.97 }],
    [accept + 0.18, { scale: 1 }],
  ])
  tl.add('.lk-button-label', [
    [accept, { opacity: 1 }],
    [accept + 0.12, { opacity: 0 }],
  ])
  tl.add('.lk-checking', [
    [accept + 0.14, { opacity: 0 }],
    [accept + 0.3, { opacity: 1 }],
  ])
  tl.add('.lk-spinner', [
    [accept, { rotate: '0deg' }],
    [OPEN + 0.27, { rotate: '810deg' }, EASE.linear],
  ])

  // Scan the project once. Each match expands into its own lane, starting at
  // the thumbnail's centre. None of the three proofs replaces another.
  tl.root.querySelectorAll('.lk-item').forEach((tile, i) => {
    const time = SCAN + i * 0.061
    const match = files.findIndex((f) => f.art === project[i])
    tl.add(tile.querySelector('.lk-sweep'), [
      [time, { translate: '-100% 0' }],
      [time + 0.32, { translate: '100% 0' }, EASE.linear],
    ])
    if (match < 0) {
      tl.add(tile, [
        [time + 0.1, { opacity: 1 }],
        [time + 0.34, { opacity: 0.32 }],
      ])
      return
    }
    tl.add(tile, [
      [time + 0.12, { scale: 1, borderColor: '#dbe1e8' }],
      [time + 0.36, { scale: 1.055, borderColor: '#4784d9' }, EASE.out],
      [OPEN, { scale: 1.055, opacity: 1 }],
      [OPEN + 0.2, { scale: 1, opacity: 0 }],
    ])
    const x = 68 + (i % 5) * 99 - 266
    const y = 281 + Math.floor(i / 5) * 94 - files[match].top - files[match].height / 2
    const start = OPEN + 0.07 * match
    tl.add('.lk-doc-' + match, [
      [start, { translate: x + 'px ' + y + 'px', scale: 0.16, opacity: 0 }],
      [start + 0.12, { opacity: 1 }],
      [start + 0.68, { translate: '0px 0px', scale: 1 }, EASE.out],
    ])
  })
  tl.add('.lk-inbox', [
    [OPEN - 0.04, { opacity: 1 }],
    [OPEN + 0.36, { opacity: 0 }],
  ])
  tl.add('.lk-request', [
    [OPEN + 0.02, { opacity: 0, translate: '0 7px' }],
    [OPEN + 0.52, { opacity: 1, translate: '0 0' }],
  ])
  animateQuote(tl, UPDATE)
  tl.add(
    '.lk-check',
    [
      [UPDATE + 0.51, { opacity: 0, scale: 0.7 }],
      [UPDATE + 0.85, { opacity: 1, scale: 1 }, EASE.pop],
    ],
    { stagger: 0.11 },
  )
}

function Envelope() {
  return (
    <svg
      width="21"
      height="21"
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

function Order() {
  return (
    <>
      Please increase our order to <mark className="lk-order">80 seats</mark>.
    </>
  )
}

function Slide() {
  return (
    <div className="lk-slide">
      <div className="lk-overview">
        {[60, 80].map((qty) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            key={qty}
            className={qty === 80 ? 'lk-new' : ''}
            src={asset('slide-' + qty)}
            alt=""
            draggable={false}
          />
        ))}
      </div>
      <div className="lk-zoom">
        <Revision name="pitch" width={500} height={72} change={[29, 22, 30, 29]} />
      </div>
    </div>
  )
}

export function DriveLinked() {
  const root = useScene('linked', DURATION, build)
  return (
    <Stage scene="linked">
      <div
        className="win"
        ref={root}
        role="img"
        aria-label="Maya asks for 80 seats instead of 60. The Excel quote, page 18 of the Word response and slide 4 of the presentation update together. The new first-year price is $100,800 before tax."
      >
        <div className="lk-inbox">
          <div className="win-bar">
            <div className="crumbs">
              <strong>AsterVale</strong>
              <span className="crumb-sep">/</span>Files
            </div>
          </div>
          <div className="lk-mail">
            <div className="lk-sender">
              <Envelope />
              <strong>Maya Chen</strong>
              <span>10:24 AM</span>
            </div>
            <p>
              <Order />
              <br />
              Keep all other terms unchanged.
            </p>
            <span className="lk-update">
              <span className="lk-button-label">Update related files</span>
              <span className="lk-checking">
                <i className="lk-spinner" />
                Checking files
              </span>
            </span>
          </div>
          <div className="lk-grid">
            {project.map((name) => (
              <div className="lk-item" key={name}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={asset(name)} alt="" draggable={false} />
                <span className="lk-sweep" />
              </div>
            ))}
          </div>
          <Cursor id="link" />
        </div>
        <div className="lk-request">
          <Envelope />
          <span>
            <Order />
          </span>
        </div>
        {files.map(({ name, where, kind, top, height }, i) => (
          <div key={name} className={'lk-doc lk-doc-' + i} style={{ top, height }}>
            <div className="lk-hdr">
              <FileIcon kind={kind} size={18} />
              <strong>{name}</strong>
              <span className="lk-check">
                <Check size={19} />
              </span>
              <span className="lk-ref">{where}</span>
            </div>
            {i === 0 ? (
              <QuoteSheet />
            ) : i === 1 ? (
              <div className="lk-clause">
                <Revision
                  name="commercial"
                  width={478}
                  height={121.19}
                  change={[131, 57, 31, 29]}
                />
              </div>
            ) : (
              <Slide />
            )}
          </div>
        ))}
      </div>
    </Stage>
  )
}
DriveLinked.duration = DURATION * 1000
DriveLinked.previews = [
  ...project.map(asset),
  ...['order', 'commercial', 'slide', 'pitch'].flatMap((name) => [
    asset(name + '-60'),
    asset(name + '-80'),
  ]),
]
