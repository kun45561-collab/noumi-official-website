'use client'

import { useEffect, type CSSProperties } from 'react'
import { prepareImages, prepareNear } from '../../homePreviews'
import { EASE, type Key, type Timeline, useScene } from './timeline'
import {
  Check,
  Chevron,
  Cursor,
  FileIcon,
  FolderIcon,
  type Kind,
  Stage,
  appear,
  asset,
  driveCursor,
} from './shared'

const DURATION = 16
const folders = ['01_Procurement', '02_Opportunity', '03_Deliverables'] as const
const files: [
  kind: Kind,
  thumbnail: string,
  folder: 0 | 1 | 2,
  filename: string,
  shortName?: string,
][] = [
  ['xlsx', 'quote', 2, 'quote 14 Oct.xlsx'],
  ['docx', 'response', 2, 'response_v1.0.docx'],
  ['pptx', 'deck', 2, 'eval deck v3.pptx'],
  ['img', 'shot1', 1, 'Screenshot 2026-10-12 at 14.22.png', 'Screenshot'],
  ['xlsx', 'matrix', 0, 'matrix_new.xlsx'],
  ['docx', 'rfp', 0, 'AV-RFP-2026-17 (1).docx', 'AV-RFP (1)'],
  ['md', 'transcript', 1, 'call notes 10-08.md', 'call notes'],
  ['xlsx', 'roi', 2, 'roi model FINAL(2).xlsx', 'roi FINAL(2)'],
  ['docx', 'msa', 0, 'MSA_Redline_v1.docx', 'Redline v1'],
  ['pdf', 'qa', 0, 'Q&A addendum 01 FINAL.pdf', 'Q&A FINAL'],
  ['img', 'shot2', 1, 'IMG_4471.jpg'],
  ['xlsx', 'map1', 1, 'MAP.xlsx'],
  ['md', 'opp', 1, 'opp brief.md'],
  ['csv', 'effort', 1, 'effort.csv'],
  ['docx', 'bid', 2, 'go-no-go.docx'],
  ['xlsx', 'specs', 0, 'specs_v2.xlsx'],
  ['xlsx', 'initmatrix', 0, 'matrix_initial.xlsx'],
  ['docx', 'agenda', 2, 'agenda_draft.docx'],
  ['xlsx', 'clause', 2, 'clause review.xlsx'],
  ['pptx', 'template', 2, 'slide template.pptx', 'template'],
  ['xlsx', 'map2', 1, 'MAP updated.xlsx'],
  ['md', 'pilot', 1, 'pilot measurement.md', 'pilot metrics'],
  ['img', 'shot3', 1, 'crm-ref.jpg'],
  ['docx', 'draft', 2, 'response_draft_old.docx', 'old draft'],
]

// Positions are in the same 532px window as the folder tree and the pointer.
const folderX = (index: number) => 96 + index * 170

function sortFiles(tl: Timeline) {
  // Clear names before shrinking the thumbnails. Each file keeps its real preview
  // until it slips behind the front of the folder it belongs to.
  tl.add('.org-label', [
    [1.41, { opacity: 1 }],
    [1.65, { opacity: 0 }],
  ])
  // Retire the grid after the final drop, including its native filename tooltips.
  tl.add('.org-grid', [
    [3.47, { visibility: 'visible' }],
    [3.48, { visibility: 'hidden' }],
  ])
  const tiles = tl.root.querySelectorAll('.org-item')
  files.forEach(([, thumb, folder], index) => {
    const drift = ((index % 3) - 1) * 9
    const x = folderX(folder) + drift
    // Start with the bottom row. Leave the first redline in view until the last drop.
    const t = thumb === 'msa' ? 2.82 : 1.87 + (files.length - index - 1) * 0.035
    // Align with the opening before dropping behind the folder front.
    tl.add(tiles[index], [
      [1.4, { translate: '0', opacity: 1 }],
      [1.87, { translate: 'calc((266px - var(--start-x)) * .23)' }, EASE.move],
      [t, {}],
      [t + 0.45, { translate: `calc(${x}px - var(--start-x))` }, EASE.move],
      [t + 0.64, {}],
      [t + 0.66, { opacity: 0 }],
    ])
    tl.add(tiles[index], [
      [1.4, { transform: 'translateY(0) scale(1)' }],
      [1.87, { transform: 'translateY(calc((90px - var(--start-y)) * .37)) scale(.7)' }, EASE.move],
      [t, {}],
      [t + 0.64, { transform: 'translateY(calc(441px - var(--start-y))) scale(.43)' }, EASE.move],
    ])
    tl.add(tiles[index].querySelector('img'), [
      [t, { transform: 'translateY(0) rotate(0deg)' }],
      [t + 0.25, { transform: `translateY(-40px) rotate(${drift}deg)` }, EASE.move],
      [t + 0.59, { transform: 'translateY(0) rotate(0deg)' }, EASE.move],
    ])
  })
  tl.add('.org-msa img', [
    [2.37, { boxShadow: '0 0 0 0 transparent' }],
    [2.57, { boxShadow: '0 0 0 3px #7aa6df' }],
  ])

  // Match the top-level folder rows before Opportunity folds shut.
  const rowY = [79, 193, 307]
  folders.forEach((_, index) => {
    const base = '.org-bin-' + index
    const close = 3.49 + index * 0.055
    const finish = 4.14
    // Separate layers let the actual thumbnail pass through the folder mouth.
    tl.add(base + ' .org-bin-label', [
      [1.54 + index * 0.055, { opacity: 0, translate: '0 20px', scale: 0.9 }],
      [1.95 + index * 0.055, { opacity: 1, translate: '0 0', scale: 1 }, EASE.out],
      [3.43, { opacity: 1 }],
      [3.65, { opacity: 0 }],
    ])
    tl.add(base + ' .org-pocket', [
      [1.92, { transform: 'perspective(240px) rotateX(0deg)' }],
      [2.24, { transform: 'perspective(240px) rotateX(-28deg)' }],
      [3.39, {}],
      [3.62, { transform: 'perspective(240px) rotateX(0deg)' }, EASE.pop],
    ])
    tl.add(base + ' .org-paper', [
      [2.38 + index * 0.03, { translate: '0 21px', opacity: 0 }],
      [2.54 + index * 0.03, { opacity: 1 }],
      [2.84 + index * 0.03, { translate: '0 0' }, EASE.out],
      [3.42, {}],
      [3.68, { translate: '0 20px', opacity: 0 }],
    ])
    tl.add(base + ' .org-bin-back, ' + base + ' .org-bin-front', [
      [1.54 + index * 0.055, { opacity: 0, translate: '0 20px', scale: 0.9 }],
      [1.95 + index * 0.055, { opacity: 1, translate: '0 0', scale: 1 }, EASE.out],
      [close, { translate: '0 0', scale: 1, opacity: 1 }],
      [
        finish,
        {
          translate: `calc(var(--org-folder-x) - ${folderX(index)}px) ${rowY[index] - 410}px`,
          scale: 'var(--org-folder-scale)',
        },
        EASE.move,
      ],
      [finish + 0.09, { opacity: 0 }],
    ])
  })
  tl.add('.org-tree', [
    [4.075, { opacity: 0 }],
    [4.36, { opacity: 1 }],
  ])
}

// Both versions travel the same distance. Lift the file clear of the tree
// before moving down, then settle it under the highlighted folder.
const moveTime = 1.85
const grab = 6.05
const automatic = 11.85

function fileRedline(tl: Timeline, row: string, start: number) {
  const first = row === '.org-draft'
  const lift = 'translateX(239px) scale(.8)'
  const horizontal: Key[] = []
  const vertical: Key[] = [
    [start + 0.2, { translate: '0 0' }],
    [start + 1.65, { translate: '0 190px' }, EASE.move],
  ]
  if (first) {
    // Make room for the new attachment. File the newer version above v1
    // so it never has to pass over the older name.
    vertical.push([10.48, {}], [10.92, { translate: '0 228px' }, EASE.move])
  } else {
    horizontal.push(
      [10.8, { opacity: 0, transform: 'translateX(35px)' }],
      [11.12, { opacity: 1, transform: 'translateX(0)' }, EASE.out],
    )
  }
  // Overlap the horizontal and vertical motion to round the corners.
  tl.add(row, vertical)
  tl.add(row, [
    ...horizontal,
    [start, { transform: 'translateX(0) scale(1)', boxShadow: '0 0 0 transparent' }],
    [
      start + 0.55,
      {
        transform: lift,
        boxShadow: '0 4px 12px #264b8224, inset 0 0 0 1px #c4d9f7',
      },
      EASE.move,
    ],
    [start + 1.3, {}],
    [
      start + moveTime,
      { transform: 'translateX(44px) scale(1)', boxShadow: '0 0 0 transparent' },
      EASE.move,
    ],
  ])
}

function build(tl: Timeline) {
  const organize = 1.35
  const drop = grab + moveTime
  const filed = automatic + moveTime

  tl.add('.org-start', [
    [organize, { opacity: 1, visibility: 'visible' }],
    [1.7, { opacity: 0, visibility: 'hidden' }],
  ])
  tl.add('.org-organize', [
    [organize - 0.08, { scale: 1 }],
    [organize, { scale: 0.96 }],
    [organize + 0.16, { scale: 1 }],
  ])
  appear(tl, '.org-files', 1.58, undefined, 0)
  sortFiles(tl)

  // Close only the unrelated branch. Keep Procurement and the path to
  // Contract_Review visible during both moves.
  tl.add('.org-opportunity .cds-chev', [
    [5.07, { rotate: '90deg' }],
    [5.44, { rotate: '0deg' }],
  ])
  tl.add('.org-children', [
    [5.07, { height: '76px', opacity: 1 }],
    [5.51, { height: '0px', opacity: 0 }, EASE.move],
  ])
  tl.add('.org-target .cds-chev', [
    [grab + 0.8, { rotate: '0deg' }],
    [grab + 1.18, { rotate: '90deg' }],
  ])
  tl.add('.org-route', [
    [grab + 0.5, { translate: '0 0' }],
    [grab + 1.22, { translate: '0 -38px' }, EASE.move],
    [10.48, {}],
    [10.92, { translate: '0 0' }, EASE.move],
    [automatic + 0.5, {}],
    [automatic + 1.22, { translate: '0 -38px' }, EASE.move],
  ])
  tl.add('.org-tail', [
    [drop - 0.1, { translate: '0 0' }],
    [drop + 0.27, { translate: '0 38px' }, EASE.move],
    [filed - 0.1, {}],
    [filed + 0.27, { translate: '0 76px' }, EASE.move],
  ])
  tl.add('.org-target', [
    [grab + 0.47, { color: '#20262e', backgroundColor: 'transparent' }],
    [grab + 0.95, { color: '#2b5ea7', backgroundColor: '#edf4ff' }],
    [drop, {}],
    [drop + 0.36, { color: '#20262e', backgroundColor: 'transparent' }],
    [automatic + 0.47, {}],
    [automatic + 0.95, { color: '#2b5ea7', backgroundColor: '#edf4ff' }],
    [filed, {}],
    [filed + 0.36, { color: '#20262e', backgroundColor: 'transparent' }],
  ])
  fileRedline(tl, '.org-draft', grab)
  tl.add('.org-draft', [
    [4.91, { backgroundColor: '#fff' }],
    [5.22, { backgroundColor: '#e7f1ff' }],
    [9.98, {}],
    [10.41, { backgroundColor: '#fff' }],
  ])
  appear(tl, '.org-rule', drop + 0.22, 10.13, 3)

  // The next attachment takes the same route without another click.
  tl.add('.org-envelope', [
    [automatic - 0.14, { opacity: 1 }],
    [automatic, { opacity: 0 }],
  ])
  tl.add('.org-incoming .cds-ficon', [
    [automatic - 0.1, { opacity: 0 }],
    [automatic + 0.08, { opacity: 1 }],
  ])
  fileRedline(tl, '.org-incoming', automatic)
  appear(tl, '.org-filed', filed + 0.22, undefined, 3)

  tl.add('.cds-cursor', [
    [grab + 0.2, { transform: 'translateY(0)' }],
    [grab + 1.65, { transform: 'translateY(190px)' }, EASE.move],
  ])
  driveCursor(
    tl,
    'org',
    [
      [0.38, 351, 151],
      [1.18, 449, 26],
      [3.76, 449, 26],
      [5.86, 324, 155],
      [grab, 324, 155],
      [grab + 0.55, 510, 155],
      [grab + 1.3, 510, 155],
      [drop, 368, 155],
      [drop + 0.19, 368, 155],
      [drop + 0.67, 470, 181],
    ],
    [organize],
    [[grab, drop]],
  )
}

function Folder({
  name,
  className = '',
  open = false,
}: {
  name: string
  className?: string
  open?: boolean
}) {
  return (
    <div className={'org-row org-folder ' + className}>
      <Chevron open={open} />
      <FolderIcon size={22} />
      <span>{name}</span>
    </div>
  )
}

export function DriveOrganize() {
  const root = useScene('organize', DURATION, build)
  useEffect(() => {
    const stage = root.current!
    return prepareNear(stage, 2300, () => prepareImages(stage))
  }, [root])
  return (
    <Stage scene="organize">
      <div
        className="win"
        ref={root}
        role="img"
        aria-label={`Noumi sorts ${files.length} files into project folders. The next contract redline arrives by email and goes into Contract Review alongside the first version.`}
      >
        <div className="win-bar">
          <div className="crumbs">
            <strong>AsterVale</strong>
            <span className="crumb-sep">/</span>
            <span className="org-stack">
              <span className="org-start">{files.length} files</span>
              <span className="org-files">Files</span>
            </span>
          </div>
          <span className="org-start org-button org-organize">Auto-organize</span>
        </div>

        <div className="org-grid">
          {files.map(([kind, thumb, , name, shortName], index) => (
            <div
              className={thumb === 'msa' ? 'org-item org-msa' : 'org-item'}
              style={
                {
                  '--col': index % 4,
                  '--row': Math.floor(index / 4),
                  '--narrow-col': index % 3,
                  '--narrow-row': Math.floor(index / 3),
                } as CSSProperties
              }
              key={thumb}
              title={name}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={asset(thumb)} alt="" draggable={false} loading="lazy" decoding="async" />
              <div className="org-label">
                <FileIcon kind={kind} size={14} />
                <span>{shortName ?? name.slice(0, name.lastIndexOf('.'))}</span>
              </div>
            </div>
          ))}
        </div>

        {/* The grid passes between the back and front of each folder. */}
        {folders.map((folder, index) => (
          <div
            className={'org-bin org-bin-' + index}
            key={folder}
            style={{ left: folderX(index) - 52 }}
          >
            <span className="org-bin-back">
              <FolderIcon size={104} />
              <span className="org-paper" />
            </span>
            <span className="org-bin-front">
              <span className="org-pocket" />
            </span>
            <span className="org-bin-label">{folder.split('_')[1]}</span>
          </div>
        ))}

        <div className="org-tree">
          <Folder name={folders[0]} className="org-root" open />
          <Folder name="RFP_Package" className="org-level-2" />
          <div className="org-body">
            <div className="org-route">
              <Folder name={folders[1]} className="org-root org-opportunity" />
              <div className="org-children">
                <Folder name="Discovery" className="org-level-2" />
                <Folder name="Business_Case" className="org-level-2" />
              </div>
              <Folder name={folders[2]} className="org-root org-deliverables" open />
              <Folder name="RFP_Response" className="org-level-2" open />
              <Folder name="Proposal" className="org-level-3" />
              <Folder name="Contract_Review" className="org-level-3 org-target" />
            </div>
            <div className="org-tail">
              <Folder name="Pricing" className="org-level-3" />
              <Folder name="Demo" className="org-level-2" />
            </div>
          </div>

          <div className="org-row org-draft">
            <FileIcon kind="docx" size={20} />
            <span>
              MSA_Redline_<b>v1</b>.docx
            </span>
          </div>
          <div className="org-row org-incoming">
            <span className="org-stack">
              <svg
                className="org-envelope"
                viewBox="0 0 24 24"
                width="22"
                height="22"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <rect x="2" y="4.5" width="20" height="15" rx="2.5" />
                <path d="m3 6 9 7 9-7" />
              </svg>
              <FileIcon kind="docx" size={20} />
            </span>
            <span>
              MSA_Redline_<b>v2</b>.docx
            </span>
          </div>

          <div className="org-row org-status org-rule">
            <Check size={17} />
            Contract redlines will go here
          </div>
          <div className="org-row org-status org-filed">
            <Check size={17} />
            Filed automatically
          </div>
        </div>
        <Cursor id="org" />
      </div>
    </Stage>
  )
}

DriveOrganize.duration = DURATION * 1000
