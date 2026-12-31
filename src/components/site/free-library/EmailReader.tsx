'use client'

import { Fragment, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useOfficialAnalytics } from '@/components/site/OfficialAnalyticsProvider'
import type { Resource } from '@/lib/site/free-library'
import { copyText, eventProps, useHydrated, type ResourceEventData } from './FreeLibraryControls'

type Messages = NonNullable<Resource['messages']>
type Letter = Messages[number]['example']
type Mode = 'example' | 'template'
type Field = 'subject' | 'body'

// Dates and the fictitious sender belong to the worked vendor correspondence only.
const headers = [
  { day: 'May 12', time: '9:08 AM', iso: '2026-05-12T09:08:00-04:00' },
  { day: 'May 12', time: '2:15 PM', iso: '2026-05-12T14:15:00-04:00' },
  { day: 'May 13', time: '10:32 AM', iso: '2026-05-13T10:32:00-04:00' },
]

function MailText({ text, blank }: { text: string; blank: boolean }) {
  return text
    .split(/(\[[^\]]+\]|(?:PS|PO)-\d+(?:-B)?|V-01|\b\d+(?::\d\d)? [ap]m(?: ET)?\b|May 1[23])/g)
    .map((value, i) => {
      if (blank && value.startsWith('[') && value !== '[V-01]')
        return (
          <span className="slot" key={i}>
            {value}
          </span>
        )
      if (/^(?:P[SO]-|V-01|[0-9]|May 1)/.test(value) && value.length < 18)
        return (
          <span className="unit" key={i}>
            {value}
          </span>
        )
      return value
    })
}

function Miniature({ letter, blank }: { letter: Letter; blank: boolean }) {
  return (
    <span className="fl-thumb-frame" data-wide aria-hidden="true">
      <span className="mini">
        <span className="m-to">
          To: <MailText text={letter.to.split(',')[0]} blank={blank} />
        </span>
        {letter.cc && (
          <span className="m-to">
            Cc: <MailText text={letter.cc} blank={blank} />
          </span>
        )}
        <span className="m-subject">
          Subject: <MailText text={letter.subject} blank={blank} />
        </span>
        <span className="m-from">From: {blank ? '[sender]' : 'Leo Park'}</span>
        <span className="m-body">
          <MailText text={letter.body} blank={blank} />
        </span>
      </span>
    </span>
  )
}

function ManualCopy({ text, close }: { text: string; close: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  useLayoutEffect(() => {
    const node = dialog.current!
    node.showModal()
    node.querySelector('textarea')?.select()
    return () => node.close()
  }, [])
  return createPortal(
    <dialog
      ref={dialog}
      className="fl-manual-copy fl-mail-fallback ph-no-capture"
      aria-label="Copy selected text"
      onCancel={close}
    >
      <form
        method="dialog"
        onSubmit={(event) => {
          event.preventDefault()
          close()
        }}
      >
        <label>
          Clipboard access is unavailable. Copy the selected text manually.
          <textarea
            readOnly
            aria-label="Text to copy"
            value={text}
            onFocus={(event) => event.currentTarget.select()}
          />
        </label>
        <button type="submit">Done</button>
      </form>
    </dialog>,
    document.body,
  )
}

function Address({ letter, stage }: { letter: Letter; stage: number }) {
  const [open, setOpen] = useState(false)
  const toggle = useRef<HTMLButtonElement>(null)
  const details = useRef<HTMLDListElement>(null)
  const [name, role] = letter.to.split(', ')
  const head = headers[stage]
  const fields = [
    ['From', 'Leo Park <leo@millbrook.example>'],
    ['To', name + (stage === 1 ? ' <sam@ironwood.example>' : ' <maya@ironwood.example>')],
    ...(letter.cc ? [['Cc', letter.cc + ' <maya@ironwood.example>']] : []),
    ['Role', role],
    ['Date', head.day + ', 2026, ' + head.time + ' ET'],
    ['Subject', letter.subject],
  ]
  useEffect(() => {
    if (!open) return
    function dismiss(event: MouseEvent) {
      if (
        event.target instanceof Node &&
        !toggle.current?.contains(event.target) &&
        !details.current?.contains(event.target)
      )
        setOpen(false)
    }
    function escape(event: KeyboardEvent) {
      if (event.key !== 'Escape') return
      setOpen(false)
      toggle.current?.focus({ preventScroll: true })
    }
    document.addEventListener('click', dismiss)
    document.addEventListener('keydown', escape)
    return () => {
      document.removeEventListener('click', dismiss)
      document.removeEventListener('keydown', escape)
    }
  }, [open])
  return (
    <>
      <div className="mail-row recipients">
        <span className="field-label">To:</span>
        <span className="contact">
          <span id="to">{name}</span>
          <button
            ref={toggle}
            className="more"
            type="button"
            aria-expanded={open}
            aria-controls="mail-details"
            aria-label="Message details"
            title="Message details"
            onClick={() => setOpen(!open)}
          >
            <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true">
              <path d="m4 6 4 4 4-4" />
            </svg>
          </button>
        </span>
      </div>
      <dl id="mail-details" ref={details} hidden={!open}>
        {fields.map(([key, value]) => (
          <Fragment key={key}>
            <dt>{key}</dt>
            <dd>{value}</dd>
          </Fragment>
        ))}
      </dl>
    </>
  )
}

function Message({
  item,
  letter,
  mode,
  stage,
}: {
  item: ResourceEventData
  letter: Letter
  mode: Mode | 'snippet'
  stage: number
}) {
  const { capture } = useOfficialAnalytics()
  const ready = useHydrated()
  const [copied, setCopied] = useState<Field | null>(null)
  const [manual, setManual] = useState('')
  const timer = useRef<number | undefined>(undefined)
  const attempt = useRef(0)
  const blank = mode === 'template'
  const head = headers[stage]
  useEffect(
    () => () => {
      attempt.current++
      window.clearTimeout(timer.current)
    },
    [],
  )
  async function copy(field: Field) {
    const current = ++attempt.current
    window.clearTimeout(timer.current)
    setCopied(null)
    const ok = await copyText(letter[field])
    // Only the enumerated field, version and ordinal identify the selection.
    if (ok)
      capture('free_resource_copy_completed', {
        ...eventProps(item),
        action: 'copy_email_' + field,
        cta_id: 'free_resource_email_' + mode + '_' + (stage + 1) + '_' + field,
        placement: mode === 'snippet' ? 'worked_example' : 'detail',
        source_path: window.location.pathname,
      })
    if (current !== attempt.current) return
    if (!ok) {
      setManual(letter[field])
      return
    }
    setCopied(field)
    timer.current = window.setTimeout(() => setCopied(null), 1750)
  }
  function copyButton(field: Field) {
    return (
      <button
        type="button"
        className={'copy-field copy-' + field + (copied === field ? ' copied' : '')}
        data-copy={field}
        data-resource-action="copy"
        aria-label={'Copy ' + field}
        disabled={!ready}
        onClick={() => copy(field)}
      >
        <span className="copy-label">
          <svg width="17" height="17" viewBox="0 0 24 24" aria-hidden="true">
            <rect x="8" y="8" width="13" height="13" rx="2.5" />
            <path d="M15.5 5V4a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v9.5a2 2 0 0 0 2 2h1" />
          </svg>
          Copy {field}
        </span>
        <span className="copied-label">
          <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
            <path d="m5 12 4.2 4.2L19 6.5" />
          </svg>
          Copied
        </span>
      </button>
    )
  }
  return (
    <article
      id="email"
      aria-labelledby="subject"
      aria-describedby={mode === 'snippet' ? undefined : 'mail-trigger'}
    >
      {mode === 'example' ? (
        <Address letter={letter} stage={stage} />
      ) : (
        <div className="mail-row recipients">
          <span className="field-label">To:</span>
          <span className="contact" id="to">
            <MailText text={letter.to} blank={blank} />
          </span>
        </div>
      )}
      {letter.cc && (
        <div id="ccrow" className="mail-row">
          <span className="field-label">Cc:</span>
          <span className="contact" id="cc">
            <MailText text={letter.cc} blank={blank} />
          </span>
        </div>
      )}
      <div className="mail-row subject-row">
        <span className="field-label">Subject:</span>
        <h2 id="subject">
          <MailText text={letter.subject} blank={blank} />
        </h2>
        {copyButton('subject')}
      </div>
      {mode !== 'snippet' && (
        <div className="mail-row sender">
          <span className="field-label">From:</span>
          <span id="from">{blank ? '[sender]' : 'Leo Park'}</span>
          {!blank && (
            <time id="sent" dateTime={head.iso}>
              {head.day}, {head.time} ET
            </time>
          )}
        </div>
      )}
      <div className="message-area">
        {copyButton('body')}
        <div id="message">
          {letter.body.split('\n\n').map((text, i) => (
            <p key={i}>
              <MailText text={text} blank={blank} />
            </p>
          ))}
        </div>
      </div>
      <span className="fl-sr" role="status">
        {copied === 'subject' ? 'Subject copied' : copied === 'body' ? 'Body copied' : ''}
      </span>
      {manual && <ManualCopy text={manual} close={() => setManual('')} />}
    </article>
  )
}

export function EmailSnippet({ item, letter }: { item: ResourceEventData; letter: Letter }) {
  return (
    <div className="mail-workspace fl-mail-snippet ph-no-capture">
      <div className="mail-reader fl-window">
        <Message mode="snippet" stage={0} item={item} letter={letter} />
      </div>
    </div>
  )
}

export function EmailReader({ item, messages }: { item: ResourceEventData; messages: Messages }) {
  const [mode, setMode] = useState<Mode>('example')
  const [stage, setStage] = useState(1)
  const { capture } = useOfficialAnalytics()
  const blank = mode === 'template'
  const message = messages[stage]
  useEffect(() => {
    function readFragment() {
      if (location.hash === '#email-template') setMode('template')
      if (location.hash === '#email-example') setMode('example')
    }
    readFragment()
    window.addEventListener('hashchange', readFragment)
    return () => window.removeEventListener('hashchange', readFragment)
  }, [])
  function choose(version: Mode, index: number, track = true) {
    if (mode === version && stage === index) return
    setMode(version)
    setStage(index)
    if (track)
      capture('official_cta_clicked', {
        ...eventProps(item),
        action: 'open_resource_preview',
        placement: 'detail',
        cta_id: 'free_resource_email_' + version + '_' + (index + 1),
        source_path: window.location.pathname,
      })
  }
  return (
    <section
      id="emails"
      className="fl-proof ph-no-capture"
      aria-label="Vendor email templates and examples"
    >
      <noscript>
        <div className="fl-sec fl-email-text">
          {messages.map((entry) => (
            <section key={entry.title}>
              <h2>{entry.title}</h2>
              <p>{entry.trigger}</p>
              <div className="fl-faq">
                {(['example', 'template'] as const).map((version) => {
                  const letter = entry[version]
                  return (
                    <details key={version}>
                      <summary>
                        {version === 'example' ? 'Worked example' : 'Blank template'}
                      </summary>
                      <p>To: {letter.to}</p>
                      {letter.cc && <p>Cc: {letter.cc}</p>}
                      <p>Subject: {letter.subject}</p>
                      <p>{letter.body}</p>
                    </details>
                  )
                })}
              </div>
            </section>
          ))}
        </div>
      </noscript>
      <div className="fl-gallery">
        <div className="fl-file-choice" role="group" aria-label="Email version">
          {(['example', 'template'] as const).map((version) => (
            <button
              id={'email-' + version}
              key={version}
              data-mode={version}
              type="button"
              aria-pressed={mode === version}
              aria-controls="email"
              onClick={(event) => choose(version, stage, event.isTrusted)}
            >
              {version === 'example' ? 'Worked example' : 'Blank template'}
            </button>
          ))}
        </div>
        <div className={'mail-workspace fl-stage-frame' + (blank ? ' blank' : '')}>
          <div
            className="mail-nav fl-thumbs"
            data-count={messages.length}
            role="group"
            aria-label="Choose an email"
            onKeyDown={(event) => {
              const delta = ['ArrowUp', 'ArrowLeft'].includes(event.key)
                ? -1
                : ['ArrowDown', 'ArrowRight'].includes(event.key)
                  ? 1
                  : 0
              if (!delta) return
              event.preventDefault()
              const next = (stage + delta + messages.length) % messages.length
              choose(mode, next)
              event.currentTarget.querySelectorAll('button')[next].focus({ preventScroll: true })
            }}
          >
            {messages.map((entry, i) => {
              const letter = entry[mode]
              const caption = entry.title
              return (
                <button
                  type="button"
                  key={entry.title}
                  className="fl-thumb stage"
                  data-stage={i}
                  aria-pressed={stage === i}
                  aria-controls="email"
                  aria-label={[caption, letter.to, letter.subject].join('. ')}
                  title={entry.trigger}
                  onClick={() => choose(mode, i)}
                >
                  <Miniature letter={letter} blank={blank} />
                  <span className="fl-thumb-caption">{caption}</span>
                </button>
              )
            })}
          </div>
          <div className="mail-reader fl-window">
            <div className="reader-bar">
              <div className="pager" role="group" aria-label="Browse emails">
                {[-1, 1].map((step) => {
                  const label = step < 0 ? 'Previous email' : 'Next email'
                  const next = stage + step
                  return (
                    <button
                      key={step}
                      type="button"
                      className="icon-btn"
                      data-step={step}
                      aria-label={label}
                      title={label}
                      disabled={next < 0 || next >= messages.length}
                      onClick={() => choose(mode, next)}
                    >
                      <svg width="18" height="18" viewBox="0 0 20 20" aria-hidden="true">
                        <path d={step < 0 ? 'm12 4-6 6 6 6' : 'm8 4 6 6-6 6'} />
                      </svg>
                    </button>
                  )
                })}
                <span className="position" aria-live="polite" aria-atomic="true">
                  {stage + 1} of {messages.length}
                </span>
              </div>
              <p id="mail-trigger" aria-live="polite" aria-atomic="true">
                {message.trigger}
              </p>
            </div>
            <Message
              key={mode + stage}
              item={item}
              stage={stage}
              mode={mode}
              letter={message[mode]}
            />
          </div>
        </div>
      </div>
    </section>
  )
}
