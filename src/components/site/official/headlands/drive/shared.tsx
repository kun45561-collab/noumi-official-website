'use client'

import type { ReactNode } from 'react'
import { EASE, type Key, type Timeline, useStageFit } from './timeline'
import './drive.css'
import './organize.css'
import './history.css'
import './linked.css'

export type Kind = 'docx' | 'xlsx' | 'pptx' | 'pdf' | 'md' | 'csv' | 'img'

export const asset = (name: string) => '/assets/home/headlands/drive/' + name + '.webp'

const badge: Record<Kind, [string, string]> = {
  docx: ['#2b67d1', 'W'],
  xlsx: ['#1f8a4c', 'X'],
  pptx: ['#d24726', 'P'],
  pdf: ['#d93a2b', ''],
  md: ['#59606d', 'M'],
  csv: ['#3f7d5a', ','],
  img: ['#7a5af0', ''],
}

/** Office-style document icon: folded page with a coloured app badge. */
export function FileIcon({ kind, size = 16 }: { kind: Kind; size?: number }) {
  const [color, letter] = badge[kind]
  return (
    <svg
      className="cds-ficon"
      width={size}
      height={size * 1.2}
      viewBox="0 0 20 24"
      aria-hidden="true"
    >
      <path
        d="M5 .75h8.6L19.25 6.4V21.5a1.75 1.75 0 0 1-1.75 1.75H5A1.75 1.75 0 0 1 3.25 21.5v-19A1.75 1.75 0 0 1 5 .75Z"
        fill="#fff"
        stroke="#cfd3da"
        strokeWidth="1"
      />
      <path
        d="M13.6.75V5a1.4 1.4 0 0 0 1.4 1.4h4.25"
        fill="#eef0f3"
        stroke="#cfd3da"
        strokeWidth="1"
      />
      <path d="M8 10h8M8 13h8M8 16h6" stroke="#dfe2e7" strokeWidth="1.1" strokeLinecap="round" />
      <rect x=".5" y="9.5" width="11" height="11" rx="2.2" fill={color} />
      {kind === 'pdf' && (
        <path
          d="M3.2 17.6c1.6-.9 3.2-3.3 3.6-5.6.1-.7-.8-.9-1-.2-.4 1.6.9 3.6 3 4.4.7.3.6 1.1-.2 1-2-.3-3.9 0-5.4.4Z"
          fill="none"
          stroke="#fff"
          strokeWidth=".9"
          strokeLinejoin="round"
        />
      )}
      {kind === 'img' && (
        <path
          d="m2.4 18.2 2.8-3.3 2 2.2 1.3-1.4 1.9 2.5Z M8 12.9a1.1 1.1 0 1 0 0-.1Z"
          fill="#fff"
        />
      )}
      {letter && (
        <text
          x="6"
          y="18.2"
          textAnchor="middle"
          fontSize={kind === 'csv' ? 10 : 7.6}
          fontWeight="700"
          fill="#fff"
          fontFamily="'Headlands Inter', system-ui, sans-serif"
        >
          {letter}
        </text>
      )}
    </svg>
  )
}

export function FolderIcon({ size = 16 }: { size?: number }) {
  return (
    <svg
      className="cds-folder"
      width={size}
      height={size * 0.82}
      viewBox="0 0 20 16.4"
      aria-hidden="true"
    >
      <path
        className="cds-folder-back"
        d="M1 2.6C1 1.7 1.7 1 2.6 1h4.6c.5 0 .9.2 1.2.5l1.4 1.5h7.6c.9 0 1.6.7 1.6 1.6v9.8c0 .9-.7 1.6-1.6 1.6H2.6c-.9 0-1.6-.7-1.6-1.6Z"
      />
      <path
        className="cds-folder-front"
        d="M1 5.6c0-.9.7-1.6 1.6-1.6h14.8c.9 0 1.6.7 1.6 1.6v8.8c0 .9-.7 1.6-1.6 1.6H2.6c-.9 0-1.6-.7-1.6-1.6Z"
      />
    </svg>
  )
}

export function Chevron({ open = false }: { open?: boolean }) {
  return (
    <svg className="cds-chev" width="10" height="10" viewBox="0 0 10 10" aria-hidden="true">
      <path
        d={open ? 'M2.5 3.8 5 6.3l2.5-2.5' : 'M3.8 2.5 6.3 5 3.8 7.5'}
        fill="none"
        stroke="currentColor"
        strokeWidth="1.3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

export function Check({ size = 12 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 12 12" aria-hidden="true">
      <path
        d="m2.6 6.3 2.2 2.2 4.6-4.9"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

/** The fixed stage that every scene draws on. */
export function Stage({ scene, children }: { scene: string; children: ReactNode }) {
  const box = useStageFit()
  return (
    <div className={'cds cds-' + scene} ref={box}>
      <div className="cds-stage">{children}</div>
    </div>
  )
}

export function Cursor({ id }: { id: string }) {
  return (
    <div className="cds-cursor" data-cursor={id}>
      <span className="cds-cursor-ring" />
      <svg
        className="cds-cursor-arrow"
        width="20"
        height="24"
        viewBox="0 0 20 24"
        aria-hidden="true"
      >
        <path
          d="M3 2.2v16.3l4.1-3.9 2.6 6.2 2.9-1.2-2.6-6.1h5.7Z"
          fill="#111"
          stroke="#fff"
          strokeWidth="1.4"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  )
}

/** Move the cursor along [time, x, y] points and press it at the given times. */
export function driveCursor(
  tl: Timeline,
  id: string,
  path: [number, number, number, string?][],
  clicks: number[] = [],
  holds: [number, number][] = [],
) {
  const root = tl.root.querySelector(`[data-cursor="${id}"]`)
  if (!root) return
  const keys: Key[] = path.map(([t, x, y, ease]) => [
    t,
    { translate: `${x}px ${y}px` },
    ease ?? EASE.move,
  ])
  const first = path[0]
  const last = path[path.length - 1]
  tl.add(root, keys)
  tl.add(root, [
    [first[0] - 0.01, { opacity: 0 }],
    [first[0] + 0.2, { opacity: 1 }],
    [last[0] + 0.6, { opacity: 1 }],
    [last[0] + 1.0, { opacity: 0 }],
  ])
  const arrow = root.querySelector('.cds-cursor-arrow')
  const ring = root.querySelector('.cds-cursor-ring')
  const press: Key[] = [[0, { scale: 1 }]]
  const pulse: Key[] = [[0, { opacity: 0, scale: 0.3 }]]
  for (const c of clicks) {
    press.push(
      [c - 0.08, { scale: 1 }],
      [c, { scale: 0.84 }, EASE.in],
      [c + 0.16, { scale: 1 }, EASE.out],
    )
    pulse.push(
      [c - 0.01, { opacity: 0, scale: 0.3 }],
      [c + 0.02, { opacity: 0.55, scale: 0.4 }],
      [c + 0.42, { opacity: 0, scale: 1.25 }, EASE.out],
    )
  }
  for (const [a, b] of holds) {
    press.push(
      [a - 0.08, { scale: 1 }],
      [a, { scale: 0.88 }, EASE.in],
      [b, { scale: 0.88 }],
      [b + 0.16, { scale: 1 }, EASE.out],
    )
  }
  tl.add(arrow, press)
  tl.add(ring, pulse)
}

/** Fade an element in and (optionally) out with a small lift. */
export function appear(
  tl: Timeline,
  target: Element | string | null,
  at: number,
  until?: number,
  lift = 6,
) {
  const keys: Key[] = [
    [at - 0.01, { opacity: 0, translate: `0 ${lift}px` }],
    [at + 0.35, { opacity: 1, translate: '0 0' }, EASE.out],
  ]
  if (until !== undefined)
    keys.push(
      [until, { opacity: 1, translate: '0 0' }],
      [until + 0.3, { opacity: 0, translate: `0 ${-lift / 2}px` }],
    )
  tl.add(target, keys)
}
