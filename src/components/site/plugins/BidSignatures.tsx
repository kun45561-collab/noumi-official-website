'use client'

import Image from 'next/image'
import { useDemo } from './useDemo'
import './BidSignatures.css'

const recipients = [
  {
    name: 'Maya Chen',
    role: 'Finance',
    status: 'Signed',
    note: 'Maya signed on Thursday. Sam is next.',
  },
  {
    name: 'Sam Lee',
    role: 'Sales director',
    status: 'Needs to sign',
    note: 'Follow up with Sam. Priya can’t sign until he does.',
  },
  {
    name: 'Priya Shah',
    role: 'Legal',
    status: 'Waiting',
    note: 'Priya gets the document after Sam signs. No reminder needed yet.',
  },
]

function Field({ index }: { index: number }) {
  if (index === 1) return <span className="ds-tag">Signature</span>
  if (index === 2)
    return (
      <svg
        width="18"
        height="20"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        viewBox="0 0 18 20"
        aria-hidden="true"
      >
        <rect x="2" y="8" width="14" height="10" rx="2" />
        <path d="M5 8V6a4 4 0 0 1 8 0v2m-4 4v3" />
      </svg>
    )
  return (
    <svg
      viewBox="0 0 132 40"
      className="ds-ink"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M4 32C18 13 35 2 31 7S15 34 20 29 49 5 44 13 24 37 32 34Q45 20 51 20C53 21 41 33 45 30L56 20Q49 34 62 21Q65 34 70 18Q58 39 49 38C41 34 82 20 74 21L69 28Q74 22 77 23M107 13C116 -10 75 19 83 29S114 11 110 8 92 28 97 28L106 21Q104 33 119 18C121 14 102 25 110 28Q120 26 124 20L120 25L130 22M21 37L124 31" />
    </svg>
  )
}

export function BidSignatures() {
  const { root, index, run, choose } = useDemo(1)
  const person = recipients[index]
  return (
    <section
      ref={root}
      className="pl-example nw-example ds-bid"
      data-source="docusign-mcp"
      aria-label="Docusign example"
    >
      <div className="ds-envelope">
        <Image unoptimized src="/assets/plugins/nav/docusign.png" alt="" width="24" height="24" />
        Docusign <span>Northstar bid</span>
      </div>
      <div className="ds-page">
        <div className="ds-title">Pricing schedule</div>
        <div className="ds-total">
          <span>120 licenses × $400</span>
          <b>$48,000</b>
        </div>
        <div className="ds-heading">Signing order</div>
        <div className="ds-route">
          {recipients.map((r, i) => (
            <button
              key={r.name}
              type="button"
              aria-pressed={index === i}
              aria-label={'Check ' + r.name + '’s status'}
              data-plugin-action="select_example"
              data-plugin-value={i + 1}
              onClick={() => choose(i)}
            >
              <span className="ds-name">
                <span key={run}>{i + 1}</span>
                {r.name}
              </span>
              <span className="ds-role">{r.role}</span>
              <span className="ds-field">
                <Field index={i} />
                {index === i && (
                  <svg
                    className="ds-inspect"
                    key={run}
                    aria-hidden="true"
                    viewBox="0 0 166 58"
                    preserveAspectRatio="none"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.3"
                    strokeLinecap="round"
                  >
                    <path
                      pathLength="1"
                      d="M135 8C102 -1 7 2 4 30S149 64 161 32C167 11 119 2 73 8"
                    />
                  </svg>
                )}
              </span>
            </button>
          ))}
        </div>
      </div>
      <div className="ds-review" key={run}>
        <Image unoptimized src="/noumi.svg" width="32" height="32" alt="" />
        <div className="nw-answer" aria-live="polite">
          <div>Noumi checked the signing order</div>
          <strong>
            {person.name} <span>·</span> {person.status}
          </strong>
          <p>{person.note}</p>
        </div>
      </div>
    </section>
  )
}
