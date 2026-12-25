'use client'
import { useEffect, useId, useRef, useState } from 'react'
import { usePathname } from 'next/navigation'
import { IconCopy } from '@/components/site/free-library/icons'

import Link from 'next/link'
import { OFFICIAL_PRODUCT_AUTH_TARGET_PATH } from '@/lib/site/official-site'
import { pluginProductEntry } from './headlands/productEntry'

export function OfficialFooterProductLink({ href, label }: { href: string; label: string }) {
  const productHref = pluginProductEntry(usePathname(), href)
  return (
    <Link
      data-analytics-cta-id={productHref ? 'plugins_footer_product_entry' : undefined}
      data-analytics-event={productHref ? 'official_cta_clicked' : undefined}
      data-analytics-placement={productHref ? 'footer' : undefined}
      data-analytics-target-path={productHref ? OFFICIAL_PRODUCT_AUTH_TARGET_PATH : undefined}
      href={productHref ?? href}
      prefetch={false}
    >
      {label}
    </Link>
  )
}

const LANGUAGES = [
  ['English', 'English'],
  ['简体中文', 'Chinese (Simplified)'],
  ['繁體中文（台灣）', 'Chinese (Traditional, Taiwan)'],
  ['繁體中文（香港）', 'Chinese (Traditional, Hong Kong)'],
  ['日本語', 'Japanese'],
  ['한국어', 'Korean'],
  ['ไทย', 'Thai'],
  ['Tiếng Việt', 'Vietnamese'],
  ['हिन्दी', 'Hindi'],
  ['español (España)', 'Spanish (Spain)'],
  ['español (Latinoamérica)', 'Spanish (Latin America)'],
  ['Deutsch', 'German'],
  ['français (France)', 'French (France)'],
  ['italiano', 'Italian'],
  ['português (Brasil)', 'Portuguese (Brazil)'],
  ['português (Portugal)', 'Portuguese (Portugal)'],
  ['Türkçe', 'Turkish'],
  ['русский', 'Russian'],
  ['українська', 'Ukrainian'],
  ['العربية', 'Arabic'],
] as const

/** Preview-only locale list; English remains the only supported language. */
export function OfficialFooterLanguage() {
  const pathname = usePathname()
  const useEnglishNames = pathname === '/compare' || pathname?.startsWith('/compare/')
  const [open, setOpen] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const id = useId()
  useEffect(() => {
    if (!open) return
    const dismiss = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false)
    }
    document.addEventListener('pointerdown', dismiss)
    return () => document.removeEventListener('pointerdown', dismiss)
  }, [open])
  return (
    <div
      className="footer-language"
      ref={root}
      onKeyDown={(event) => {
        if (event.key === 'Escape') {
          setOpen(false)
          trigger.current?.focus()
        }
        if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
          event.preventDefault()
          if (!open) setOpen(true)
          requestAnimationFrame(() =>
            root.current
              ?.querySelector<HTMLButtonElement>('[role="option"][aria-selected="true"]')
              ?.focus(),
          )
        }
      }}
    >
      <button
        className="footer-language__trigger"
        ref={trigger}
        type="button"
        aria-label="Language: English"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen(!open)}
      >
        <svg
          aria-hidden="true"
          width="20"
          height="20"
          viewBox="0 0 20 20"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.2"
        >
          <circle cx="10" cy="10" r="7" />
          <ellipse cx="10" cy="10" rx="3" ry="7" />
          <path d="M3 10h14" />
        </svg>
        <span>English</span>
        <svg
          className="footer-language__caret"
          aria-hidden="true"
          width="20"
          height="20"
          viewBox="0 0 20 20"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.2"
        >
          <path d="m4 7 6 6 6-6" />
        </svg>
      </button>
      {open && (
        <div className="footer-language__panel" role="listbox" aria-label="Language" id={id}>
          {LANGUAGES.map(([nativeName, englishName], index) => (
            <button
              type="button"
              role="option"
              key={nativeName}
              aria-selected={index === 0}
              aria-disabled={index !== 0}
              onClick={() => {
                if (index === 0) {
                  setOpen(false)
                  trigger.current?.focus()
                }
              }}
            >
              {useEnglishNames ? englishName : nativeName}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

/** Copy works on both HTTPS and the internal HTTP development preview. */
export function OfficialFooterContact({ email, label }: { email: string; label: string }) {
  const [status, setStatus] = useState<'copied' | 'manual' | null>(null)
  const dismissTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  useEffect(
    () => () => {
      if (dismissTimer.current) clearTimeout(dismissTimer.current)
    },
    [],
  )
  const copy = async () => {
    let copied = false
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(email)
        copied = true
      }
    } catch {
      /* HTTP/permission fallback below. */
    }
    if (!copied) {
      const previousFocus = document.activeElement as HTMLElement | null
      const field = document.createElement('textarea')
      field.value = email
      field.setAttribute('readonly', '')
      field.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0;'
      document.body.appendChild(field)
      field.select()
      try {
        copied = document.execCommand('copy')
      } catch {
        copied = false
      } finally {
        field.remove()
        previousFocus?.focus()
      }
    }
    if (dismissTimer.current) clearTimeout(dismissTimer.current)
    setStatus(copied ? 'copied' : 'manual')
    dismissTimer.current = setTimeout(() => setStatus(null), 4000)
  }
  return (
    <div className="footer-contact">
      {/* The anchor stays in the markup so the address works without JavaScript. */}
      <a className="footer-contact__link" href={`mailto:${email}`}>
        {label}
      </a>
      <span className="footer-contact__copy">
        <button
          type="button"
          className="footer-contact__button"
          aria-label={`Copy ${email}`}
          onClick={copy}
          onKeyDown={(event) => {
            if (event.key === 'Escape') setStatus(null)
          }}
        >
          <IconCopy size={18} />
        </button>
        {status && (
          <span role="status" className="footer-copy-toast" data-copy-state={status}>
            {status === 'copied' && <span>Copied: </span>}
            {email.slice(0, email.indexOf('@') + 1)}
            <wbr />
            {email.slice(email.indexOf('@') + 1)}
          </span>
        )}
      </span>
    </div>
  )
}
