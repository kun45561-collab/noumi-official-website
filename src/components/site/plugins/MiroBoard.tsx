'use client'

import Image from 'next/image'

import { useDemo } from './useDemo'
import './MiroBoard.css'

const returns = [
  { amount: 640, receipt: false },
  { amount: 640, receipt: true },
  { amount: 80, receipt: false },
]

// Keep the drawing anchored to the chosen return. The two arrows follow
// different axes once the workshop board is narrow enough to stack.
function Trace({ index, first }: { index: number; first: boolean }) {
  const row = 150 + index * 100
  const col = (1000 / 3) * (index + 0.5)
  const noteY = first ? 120 : 380
  const noteX = first ? 250 : 750
  const tipY = first ? 233 : 267
  return (
    <>
      <svg className="mw-wide" viewBox="0 0 1000 500" preserveAspectRatio="none">
        <path
          pathLength="1"
          d={'M252 ' + row + ' C307 ' + row + ',296 ' + noteY + ',352 ' + noteY}
        />
        <path
          className="mw-to-result"
          pathLength="1"
          d={'M596 ' + noteY + ' C655 ' + noteY + ',637 ' + tipY + ',692 ' + tipY}
        />
        <path className="mw-to-result" pathLength="1" d={'M678 ' + (tipY - 9) + ' l14 9 -15 9'} />
      </svg>
      <svg className="mw-narrow" viewBox="0 0 1000 300" preserveAspectRatio="none">
        <path
          pathLength="1"
          d={'M' + col + ' 0 C' + col + ' 41,' + noteX + ' 15,' + noteX + ' 55'}
        />
        <path
          className="mw-to-result"
          pathLength="1"
          d={'M' + noteX + ' 245 C' + noteX + ' 274,500 255,500 290'}
        />
        <path className="mw-to-result" pathLength="1" d="M480 284L500 291 520 284" />
      </svg>
    </>
  )
}

export function MiroBoard() {
  const { root, index, run, choose } = useDemo()
  const { amount, receipt } = returns[index]
  const high = amount > 500
  const unresolved = high && !receipt
  return (
    <section
      ref={root}
      className="pl-example nw-example mw-board"
      data-source="miro-mcp"
      aria-label="Miro example"
    >
      <div className="mw-title">
        <Image unoptimized src="/assets/plugins/nav/miro.png" alt="Miro" width="24" height="24" />
        Returns workshop
      </div>
      <div className="mw-workspace">
        <div className="mw-cases" role="group" aria-label="Test a return">
          <strong>Test a return</strong>
          {returns.map((item, i) => (
            <button
              key={i}
              type="button"
              aria-pressed={index === i}
              data-plugin-action="select_example"
              data-plugin-value={i + 1}
              onClick={() => choose(i)}
            >
              <b>£{item.amount}</b>
              <span>{item.receipt ? 'With receipt' : 'No receipt'}</span>
            </button>
          ))}
        </div>
        <div className="mw-routing" key={run} data-choice={index} aria-hidden="true">
          {high && <Trace index={index} first />}
          {!receipt && <Trace index={index} first={false} />}
          <span className="mw-pointer">
            <svg width="19" height="19" viewBox="0 0 20 20">
              <path d="M1 1 18.7 9 11 11.2 8.8 19Z" />
            </svg>
            <span>Noumi</span>
          </span>
        </div>
        <div className="mw-notes" key={'notes' + run}>
          <div className="mw-note" data-match={high}>
            <span>Over £500?</span>
            Manager approval
          </div>
          <div className="mw-note" data-match={!receipt}>
            <span>No receipt?</span>
            Store credit only
          </div>
        </div>
        <div className="mw-response" aria-live="polite" aria-atomic="true">
          <div key={run} className="nw-answer mw-finding">
            <strong>
              <Image unoptimized src="/noumi.svg" width="25" height="25" alt="" />
              {unresolved ? 'Noumi found a gap' : 'Noumi’s draft rule'}
            </strong>
            <p>
              {unresolved
                ? 'Does £' + amount + ' in store credit need a manager’s approval?'
                : high
                  ? 'A manager must approve this £' + amount + ' refund.'
                  : 'Offer £' + amount + ' in store credit without a receipt.'}
            </p>
            <svg viewBox="0 0 184 12" fill="none" aria-hidden="true">
              <path pathLength="1" d="M2 9Q88 1 181 3Q79 5 35 10" />
            </svg>
          </div>
        </div>
      </div>
    </section>
  )
}
