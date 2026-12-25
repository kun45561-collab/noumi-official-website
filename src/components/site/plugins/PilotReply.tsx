'use client'

import Image from 'next/image'

import { type CSSProperties } from 'react'
import { PluginBrandLogo } from './PluginIcons'
import { useDemo } from './useDemo'
import './PilotReply.css'

const pilotMail = [
  {
    name: 'Maya Chen',
    color: '#8c3e6b',
    before: 'Can we invite ',
    ask: '15 people',
    after: ' to the pilot?',
    count: 15,
    covered: 10,
    unit: 'seats',
    reply: 'We can start with 10 people. Would you like a quote for the other 5 seats?',
  },
  {
    name: 'Leo Park',
    color: '#16665b',
    before: 'Can we run it at ',
    ask: 'all 3 sites',
    after: '?',
    count: 3,
    covered: 3,
    unit: 'sites',
    reply: 'All three sites are covered. Could you send me a contact for each location?',
  },
  {
    name: 'Sam Patel',
    color: '#3a6094',
    before: 'Could we keep access for ',
    ask: '6 weeks',
    after: '?',
    count: 6,
    covered: 4,
    unit: 'weeks',
    reply: 'The pilot runs for four weeks. I’ll check whether we can extend it by two weeks.',
  },
] as const

function Units({ mail }: { mail: (typeof pilotMail)[number] }) {
  return (
    <div className="gm-units" aria-hidden="true">
      {Array.from({ length: mail.count }, (_, i) => (
        <svg
          key={i}
          viewBox="0 0 20 22"
          data-extra={i >= mail.covered}
          style={{ '--unit': (i * 700) / mail.count + 'ms' } as CSSProperties}
        >
          {mail.unit === 'seats' ? (
            <>
              <circle cx="10" cy="6" r="4.5" />
              <path d="M1.8 19v-2C1.8 10 18.2 10 18.2 17v2Q18.2 20 17 20H3Q1.8 20 1.8 19" />
            </>
          ) : mail.unit === 'sites' ? (
            <path
              fillRule="evenodd"
              d="M1 20V2h12v7h6v11zm3-15v2h2V5zm4 0v2h2V5zm-4 5v2h2v-2zm4 0v2h2v-2zm-4 5v2h2v-2zm4 0v2h2v-2zm6-3v5h2v-5z"
            />
          ) : (
            <path
              fillRule="evenodd"
              d="M2 4h2V1h2v3h8V1h2v3h2q2 0 2 2v12q0 2-2 2H2q-2 0-2-2V6q0-2 2-2zm0 5v9h16V9zm3 2h3v2H5zm6 0h3v2h-3z"
            />
          )}
        </svg>
      ))}
    </div>
  )
}

export function PilotReply() {
  const { root, index, run, choose } = useDemo()
  return (
    <section
      className="pl-example nw-example gm-pilot"
      ref={root}
      data-source="gmail"
      aria-label="Gmail example"
    >
      <div className="gm-title">
        <PluginBrandLogo name="Gmail" />
        Northstar pilot <span>Inbox</span>
      </div>
      {pilotMail.map((mail, i) => {
        const gap = mail.count - mail.covered
        return (
          <div className="gm-row" key={mail.name}>
            <button
              type="button"
              aria-pressed={i === index}
              data-plugin-action="select_example"
              data-plugin-value={i + 1}
              onClick={() => choose(i)}
              aria-label={'Draft a reply to ' + mail.name}
            >
              <span className="gm-initial" style={{ background: mail.color }}>
                {mail.name[0]}
              </span>
              <b>{mail.name}</b>
              <span className="gm-ask" key={i === index ? run : -1}>
                {mail.before}
                <mark>{mail.ask}</mark>
                {mail.after}
              </span>
              <svg
                width="18"
                height="18"
                viewBox="0 0 18 18"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.7"
                aria-hidden="true"
              >
                <path d="m4 7 5 5 5-5" />
              </svg>
            </button>
            {i === index && (
              <div className="gm-open" key={run}>
                <div className="gm-check">
                  <Image unoptimized src="/noumi.svg" width="26" height="26" alt="" />
                  <strong>Noumi checks the pilot plan</strong>
                </div>
                <div className="gm-proof">
                  <Units mail={mail} />
                  <div>
                    <b>
                      {mail.covered} {mail.unit}
                    </b>{' '}
                    included
                    {gap > 0 && (
                      <>
                        {' '}
                        · <b>{gap} extra</b>
                      </>
                    )}
                  </div>
                </div>
                <div className="gm-draft">
                  <div>
                    <svg
                      width="19"
                      height="19"
                      viewBox="0 0 24 24"
                      fill="currentColor"
                      aria-hidden="true"
                    >
                      <path d="M10 3 1 11l9 8v-5c6 0 9 2 12 6-1-8-5-11-12-12z" />
                    </svg>
                    <strong>Draft</strong> to {mail.name}
                  </div>
                  <p className="nw-answer" aria-live="polite">
                    <span>
                      Hi {mail.name.split(' ')[0]},<br />
                    </span>
                    {mail.reply.split(' ').map((word, k) => (
                      <span key={k} style={{ animationDelay: 1600 + k * 72 + 'ms' }}>
                        {word}{' '}
                      </span>
                    ))}
                  </p>
                </div>
              </div>
            )}
          </div>
        )
      })}
    </section>
  )
}
