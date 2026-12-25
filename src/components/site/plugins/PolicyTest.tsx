'use client'

import Image from 'next/image'

import { PluginBrandLogo } from './PluginIcons'
import { useDemo } from './useDemo'
import './PolicyTest.css'

const threshold = 50
const rules = [
  { source: 'Checkout spec', phrase: 'over', includes: false },
  { source: 'Launch notes', phrase: 'at least', includes: true },
]
const amounts = [threshold - 1, threshold, threshold + 1]

export function PolicyTest() {
  const { root, index, run, choose } = useDemo(1)
  const amount = amounts[index]
  const checks = rules.map((r) => ({
    ...r,
    free: r.includes ? amount >= threshold : amount > threshold,
  }))
  const mismatch = checks[0].free !== checks[1].free
  return (
    <section
      ref={root}
      className="pl-example nw-example nt-check"
      aria-label="Notion example"
      data-source="notion"
    >
      <div className="nt-sheet">
        <div className="nt-location">
          <PluginBrandLogo name="Notion" /> Product <span>/</span> Checkout
        </div>
        <h3>When is shipping free?</h3>
        <div className="nt-table" key={run}>
          {checks.map(({ source, phrase, free }) => (
            <div key={source}>
              <span className="nt-document">
                <svg
                  width="16"
                  height="20"
                  viewBox="0 0 16 20"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.4"
                  aria-hidden="true"
                >
                  <path d="M2 1.5h7l5 5v12H2zm7 0v5h5M4.5 10h7m-7 3.5H10" />
                </svg>
                {source}
              </span>
              <span className="nt-rule">
                Orders{' '}
                <mark>
                  {phrase} ${threshold}
                </mark>
              </span>
              <span className="nt-verdict" data-free={free}>
                {free ? 'Free shipping' : 'Charge shipping'}
              </span>
            </div>
          ))}
        </div>
        <div className="nt-order">
          <svg
            width="22"
            height="22"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M2 3h3l2.6 12h11L22 7H6" />
            <circle cx="9" cy="20" r="1.3" />
            <circle cx="18" cy="20" r="1.3" />
          </svg>
          Test an order
        </div>
        <div className="nt-line" data-index={index}>
          <div className="nt-trace" key={run} aria-hidden="true" />
          {amounts.map((value, i) => (
            <button
              type="button"
              key={value}
              aria-pressed={i === index}
              data-plugin-action="select_example"
              data-plugin-value={i + 1}
              onClick={() => choose(i)}
            >
              <span>${value}</span>
            </button>
          ))}
        </div>
        <div className="nt-finding" key={'finding' + run} data-gap={mismatch}>
          <Image unoptimized src="/noumi.svg" width="32" height="32" alt="" />
          <div className="nw-answer" aria-live="polite">
            <b>Noumi {mismatch ? 'found a conflict' : 'checked both rules'}</b>
            <div>
              {mismatch
                ? 'Should a $50 order ship free?'
                : 'Both rules ' +
                  (checks[0].free ? 'waive' : 'charge') +
                  ' shipping at $' +
                  amount +
                  '.'}
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
