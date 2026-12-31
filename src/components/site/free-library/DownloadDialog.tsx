'use client'

import { useEffect, useId, useRef, useState, type FormEvent } from 'react'
import { createPortal } from 'react-dom'
import { libraryConsent, type LibraryPlacement } from '@/lib/site/library-subscription'
import { IconCheck, IconDownload } from './icons'

export type DownloadStep = 'view' | 'subscribe' | 'only' | 'subscribe_success' | 'close'

type Props = {
  resource: string
  placement: LibraryPlacement
  href: string
  saveAs?: string
  onTrack: (step: DownloadStep, outcome?: 'invalid_email') => void
  onClose: () => void
}

export function DownloadDialog({ resource, placement, href, saveAs, onTrack, onClose }: Props) {
  const dialog = useRef<HTMLDialogElement>(null)
  const email = useRef<HTMLInputElement>(null)
  const download = useRef<HTMLAnchorElement>(null)
  const viewed = useRef(false)
  const started = useRef(false)
  const submitting = useRef(false)
  const [state, setState] = useState<'idle' | 'saving' | 'saved' | 'failed'>('idle')
  const id = useId()
  const filename = saveAs ?? href.split(/[?#]/)[0].split('/').pop()

  useEffect(() => {
    const node = dialog.current!
    node.showModal()
    return () => node.close()
  }, [])

  // Count each visible dialog once, including under Strict Mode and provider re-renders.
  useEffect(() => {
    if (dialog.current?.open && !viewed.current) {
      viewed.current = true
      onTrack('view')
    }
  }, [onTrack])

  useEffect(() => {
    if (state !== 'saved') return
    const timer = window.setTimeout(() => dialog.current?.close(), 1800)
    return () => window.clearTimeout(timer)
  }, [state])

  async function subscribe(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (submitting.current || state === 'saved') return
    submitting.current = true
    const address = email.current!.value.trim()
    // Use the original file URL during the user gesture, even when the API is unavailable.
    if (!started.current) {
      started.current = true
      download.current!.click()
      onTrack('subscribe')
    }
    setState('saving')
    try {
      const response = await fetch('/api/site/library-subscriptions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: address, resource, placement, consent: true }),
        keepalive: true,
        signal: AbortSignal.timeout(8000),
      })
      // 204 acknowledges the request, including duplicates. It does not prove a new signup.
      if (response.status === 204) {
        setState('saved')
        onTrack('subscribe_success')
      } else {
        setState('failed')
      }
    } catch {
      setState('failed')
    } finally {
      submitting.current = false
    }
  }

  return createPortal(
    <dialog
      ref={dialog}
      className="fl-page fl-download-dialog ph-no-capture"
      aria-labelledby={id}
      aria-describedby={id + '-copy'}
      onClose={(event) => {
        if (event.currentTarget.open) return
        // Escape, the close button and the backdrop share this path. Ignore post-download closes.
        if (!started.current) onTrack('close')
        onClose()
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) dialog.current?.close()
      }}
    >
      <div className="fl-download-inner">
        <button
          type="button"
          className="fl-download-close"
          aria-label="Close"
          onClick={() => dialog.current?.close()}
        >
          <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true">
            <path
              d="m5 5 10 10M15 5 5 15"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
            />
          </svg>
        </button>
        <div className="fl-download-file">
          <span>
            <IconDownload size={19} />
          </span>
          <b title={filename}>{filename}</b>
        </div>
        <h2 id={id}>
          {state === 'saved' ? 'Thanks! Your download has started.' : 'Want more like this?'}
        </h2>
        <p id={id + '-copy'} aria-live="polite">
          {state === 'saved' ? 'Your download has started.' : libraryConsent}
        </p>
        {state !== 'saved' && (
          <form onSubmit={subscribe}>
            <input
              type="email"
              ref={email}
              aria-label="Email address for updates"
              placeholder="Email address (optional)"
              autoComplete="email"
              required
              onInvalid={() => {
                if (!started.current) onTrack('subscribe', 'invalid_email')
              }}
              maxLength={254}
              pattern=".+@.+[.].+"
              readOnly={state === 'saving'}
              className="ph-no-capture"
            />
            {state === 'failed' && (
              <p className="fl-download-error" role="alert">
                Your download has started. We could not save your email. Check the address and try
                again.
              </p>
            )}
            <button type="submit" className="fl-btn fl-btn-primary" disabled={state === 'saving'}>
              {state === 'saving'
                ? 'Saving…'
                : state === 'failed'
                  ? 'Retry subscription'
                  : 'Subscribe & download'}
            </button>
            <a ref={download} href={href} download={saveAs ?? true} hidden aria-hidden="true" />
            {state === 'idle' ? (
              <a
                className="fl-btn fl-btn-secondary"
                href={href}
                download={saveAs ?? true}
                onClick={() => {
                  started.current = true
                  dialog.current?.close()
                  onTrack('only')
                }}
              >
                Just download
              </a>
            ) : (
              <button
                type="button"
                className="fl-btn fl-btn-secondary"
                onClick={() => dialog.current?.close()}
              >
                Close
              </button>
            )}
            <p className="fl-download-note">
              <a href="/privacy" target="_blank" rel="noopener noreferrer">
                Privacy policy
              </a>
            </p>
          </form>
        )}
        {state === 'saved' && (
          <div role="status" className="fl-download-saved">
            <IconCheck /> Request received
          </div>
        )}
      </div>
    </dialog>,
    document.body,
  )
}
