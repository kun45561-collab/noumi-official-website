'use client'

import { asset } from './shared'
import { EASE, type Timeline } from './timeline'
import './quote.css'

// Highlight coordinates in the exported document, before it is fitted to the stage.
type Area = [left: number, top: number, width: number, height: number]
export function Revision({
  name,
  width,
  height,
  change,
}: {
  name: string
  width: number
  height: number
  change?: Area
}) {
  return (
    <div className="lk-export" style={{ aspectRatio: width + ' / ' + height }}>
      {[60, 80].map((qty) => (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={asset(name + '-' + qty)}
          key={qty}
          className={qty === 80 ? 'lk-new' : ''}
          alt=""
          draggable={false}
        />
      ))}
      {change && (
        <span
          className="lk-quantity"
          style={{
            left: (100 * change[0]) / width + '%',
            top: (100 * change[1]) / height + '%',
            width: (100 * change[2]) / width + '%',
            height: (100 * change[3]) / height + '%',
          }}
        />
      )}
    </div>
  )
}

export function animateQuote(tl: Timeline, at: number) {
  // The sheet's prices, both slide views and the Word clause change in one frame.
  // Animate the emphasis separately so digits stay legible even when paused.
  tl.add('.lk-new', [
    [at, { opacity: 0 }],
    [at + 0.19, { opacity: 1 }, 'steps(1, end)'],
  ])
  tl.add('.lk-quantity', [
    [at - 0.86, { backgroundColor: 'transparent', scale: 0.95 }],
    [at - 0.45, { backgroundColor: '#ffedbd', scale: 1 }],
    [at + 0.18, { backgroundColor: '#ffedbd', scale: 1 }],
    [at + 0.32, { backgroundColor: '#9beac1', scale: 1.13 }, EASE.out],
    [at + 0.68, { scale: 1 }],
    [at + 1.2, { backgroundColor: '#d1f5e0' }],
  ])
  tl.add('.qs-selection', [
    [at - 1.1, { opacity: 0 }],
    [at - 0.86, { opacity: 1 }],
    [at + 0.85, { opacity: 1 }],
    [at + 1.12, { opacity: 0 }],
  ])
}

export function QuoteSheet() {
  return (
    <div className="qs">
      <div className="qs-seats">
        <Revision name="order" width={512} height={266} change={[231, 66, 37, 31]} />
        <span className="qs-selection" />
      </div>
      <div className="qs-total">
        <Revision name="order" width={512} height={266} />
      </div>
    </div>
  )
}
