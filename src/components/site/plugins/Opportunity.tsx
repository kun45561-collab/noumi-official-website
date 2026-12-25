'use client'

import Image from 'next/image'

import { PluginBrandLogo } from './PluginIcons'
import { useDemo } from './useDemo'
import './Opportunity.css'

const agendas = [
  [
    [3, 'Sign in as an employee'],
    [7, 'Disable the user in Okta'],
    [5, 'Retest the open session'],
  ],
  [
    [5, 'Sign in on two devices'],
    [10, 'Disable the user in Okta'],
    [10, 'Retest both sessions'],
    [5, 'Review the audit log'],
  ],
  [
    [5, 'Sign in on two devices'],
    [10, 'Disable the user in Okta'],
    [10, 'Retest both sessions'],
    [10, 'Review the audit log'],
    [10, 'Let Northstar run the test'],
  ],
] as const

// Every mark on the dial represents one minute of the meeting.
const plans = agendas.map((agenda) => {
  let length = 0
  const steps = agenda.map(([minutes, task]) => {
    const start = length
    length += minutes
    return { start, minutes, task }
  })
  return { length, steps }
})

export function Opportunity() {
  const { root, index, run, choose } = useDemo()
  const { length, steps } = plans[index]
  return (
    <section
      ref={root}
      className="pl-example nw-example sf-call"
      data-source="salesforce"
      aria-label="Salesforce example"
    >
      <div className="sf-brief">
        <div>
          <PluginBrandLogo name="Salesforce" />
          Opportunity
          <svg viewBox="0 0 14 14" width="14" height="14" aria-hidden="true">
            <path d="m5 2 5 5-5 5" stroke="currentColor" fill="none" strokeWidth="1.6" />
          </svg>
          <strong>Northstar Health</strong>
        </div>
        <p>
          “Can you show us how to <mark key={run}>revoke access in Okta</mark>?”
        </p>
      </div>
      <div className="sf-plan">
        <div className="sf-dial" role="group" aria-label="Choose the demo length">
          <svg viewBox="0 0 240 240" aria-hidden="true">
            {Array.from({ length: 60 }, (_, i) => (
              <path
                key={i}
                transform={'rotate(' + i * 6 + ' 120 120)'}
                stroke={i % 5 ? '#a3a7b2' : '#4b4e60'}
                d={i % 5 ? 'M120 21v4' : 'M120 17v8'}
              />
            ))}
            <circle cx="120" cy="120" r="78" strokeWidth="20" stroke="#f0f1f5" fill="none" />
            <g key={run} fill="none" strokeWidth="20">
              {steps.map(({ start, minutes, task }) => (
                <circle
                  key={task}
                  cx="120"
                  cy="120"
                  r="78"
                  transform={'rotate(' + (start * 6 - 89.1) + ' 120 120)'}
                  pathLength="60"
                  strokeDasharray={minutes - 0.3 + ' 60'}
                />
              ))}
            </g>
          </svg>
          <div className="sf-duration" aria-hidden="true">
            <strong>{length}</strong>minutes
          </div>
          {plans.map(({ length: total }, i) => (
            <button
              key={total}
              type="button"
              aria-label={total + ' minute demo'}
              aria-pressed={index === i}
              data-plugin-action="select_example"
              data-plugin-value={i + 1}
              onClick={() => choose(i)}
            >
              {total}
            </button>
          ))}
        </div>
        <div className="nw-answer" aria-live="polite" aria-atomic="true">
          <div className="sf-agenda">
            <Image unoptimized src="/noumi.svg" width="30" height="30" alt="" />
            Noumi’s demo agenda
          </div>
          <ol key={run}>
            {steps.map(({ task, minutes }) => (
              <li key={task}>
                <span>{task}</span>
                <b>{minutes} min</b>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  )
}
