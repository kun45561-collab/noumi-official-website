'use client'

import Image from 'next/image'

import { type CSSProperties } from 'react'
import { useDemo } from './useDemo'
import './ScopeChange.css'

const baseline = 2
const daysPerSite = 2
const dayRate = 900
const options = [3, 4, 5]
const weekdays = ['M', 'T', 'W', 'T', 'F']

export function ScopeChange() {
  const { root, index, run, choose } = useDemo(1)
  const totalSites = options[index]
  const extra = (totalSites - baseline) * daysPerSite
  const cost = extra * dayRate
  const reviewer =
    cost > 4000
      ? 'Over $4,000. Elena Ruiz in Finance must approve.'
      : 'Alex Wu can approve changes up to $4,000.'
  const money = (n: number) => '$' + n.toLocaleString('en-US')
  return (
    <section
      className="pl-example nw-example rv-change"
      ref={root}
      data-source="atlassian-rovo"
      aria-label="Atlassian Rovo example"
    >
      <div className="rv-task">
        <div className="rv-key">
          <Image unoptimized src="/assets/plugins/nav/rovo.svg" width="24" height="24" alt="" />
          Rovo <span>/</span> Jira <span>/</span> OPS-214
        </div>
        <div className="rv-request">
          <span>Expand the rollout to</span>
          <div role="group" aria-label="Number of sites">
            {options.map((n, i) => (
              <button
                type="button"
                key={n}
                aria-label={n + ' sites'}
                aria-pressed={i === index}
                data-plugin-action="select_example"
                data-plugin-value={i + 1}
                onClick={() => choose(i)}
              >
                {n}
              </button>
            ))}
          </div>
          sites
        </div>
      </div>
      <div className="rv-estimate">
        <div className="rv-source">
          <svg width="21" height="21" viewBox="0 0 24 24" aria-hidden="true">
            <path
              fill="#1868db"
              d="M2.6 16.4c2.4-5.6 5.5-6.6 10.8-4.1l7.5 3.5-2.1 5.1-7-3.3c-2.5-1.2-3.4-1-4.6 1.6l-.8 1.6-5-2.4Z"
            />
            <path
              fill="#0c419d"
              d="M21.4 7.6c-2.4 5.6-5.5 6.6-10.8 4.1L3.1 8.2l2.1-5.1 7 3.3c2.5 1.2 3.4 1 4.6-1.6l.8-1.6 5 2.4Z"
            />
          </svg>
          Confluence scope{' '}
          <span>
            {daysPerSite} days per site at {money(dayRate)}/day
          </span>
        </div>
        <div
          className="rv-plan"
          style={
            {
              '--base': baseline * daysPerSite * 10 + '%',
              '--extra': extra * 10 + '%',
            } as CSSProperties
          }
        >
          <div className="rv-weeks">
            <span>Week 1</span>
            <span>Week 2</span>
          </div>
          <div className="rv-days" aria-hidden="true">
            {[...weekdays, ...weekdays].map((d, i) => (
              <span key={i}>{d}</span>
            ))}
          </div>
          <span className="rv-base">Approved</span>
          <div className="rv-slots">
            <span>{baseline} sites</span>
          </div>
          <span className="rv-revised">Requested</span>
          <div className="rv-slots" key={run}>
            <span>{baseline} sites</span>
            <b>+{extra} days</b>
          </div>
        </div>
        <div className="rv-decision" key={'decision' + run}>
          <div className="rv-by">
            <Image unoptimized src="/noumi.svg" width="28" height="28" alt="" />
            Noumi’s change estimate
          </div>
          <div className="nw-answer" aria-live="polite">
            <div>
              <strong>{money(cost)}</strong> <span>extra</span>
            </div>
            <div>
              <b>
                {extra} days × {money(dayRate)}
              </b>
              <p>{reviewer}</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
