'use client'

import { useEffect, useRef, useState } from 'react'
import { CheckIcon, CloseIcon, CopyIcon } from './PluginIcons'
import { copyPluginText } from './copyPluginText'

export function ProofPreview({
  file,
  name,
  image,
  alt,
}: {
  file: string
  name: string
  image: string
  alt?: string
}) {
  const [lightboxSrc, setLightboxSrc] = useState<string | null>(null)
  const [enlarged, setEnlarged] = useState(false)
  const closeBtnRef = useRef<HTMLButtonElement | null>(null)
  const prevFocusRef = useRef<HTMLElement | null>(null)

  useEffect(() => {
    if (!lightboxSrc) return
    const originalOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    prevFocusRef.current = document.activeElement as HTMLElement | null
    closeBtnRef.current?.focus()
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxSrc(null)
    }
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = originalOverflow
      window.removeEventListener('keydown', onKey)
      prevFocusRef.current?.focus()
    }
  }, [lightboxSrc])

  return (
    <>
      <div className="pl-proof-win">
        <div className="pl-proof-bar">
          <b>{file}</b>
          <button
            type="button"
            data-plugin-action="open_example"
            onClick={() => {
              setEnlarged(false)
              setLightboxSrc(image)
            }}
          >
            Full size
          </button>
        </div>
        <button
          type="button"
          className="pl-proof-body"
          data-plugin-action="open_example"
          onClick={() => {
            setEnlarged(false)
            setLightboxSrc(image)
          }}
          aria-label={`Open full size preview of ${name}`}
        >
          <img src={image} alt={alt || `${name} deliverable preview`} width={780} height={540} />
        </button>
      </div>
      {/* Full-size Lightbox */}
      {lightboxSrc && (
        <div
          className="pl-lightbox"
          role="dialog"
          aria-modal="true"
          aria-label="Full size deliverable preview"
          onClick={(e) => {
            if (e.target === e.currentTarget) setLightboxSrc(null)
          }}
        >
          <button
            ref={closeBtnRef}
            className="pl-lightbox-close"
            type="button"
            aria-label="Close preview"
            data-plugin-action="close_example"
            onClick={() => setLightboxSrc(null)}
          >
            <CloseIcon size={20} />
          </button>
          <button
            className="pl-preview-zoom"
            type="button"
            data-plugin-action={enlarged ? 'zoom_out' : 'zoom_in'}
            onClick={() => setEnlarged(!enlarged)}
          >
            {enlarged ? 'Fit to screen' : 'Zoom in'}
          </button>
          <div className="pl-preview-scroll" data-zoom={enlarged || undefined}>
            <img src={lightboxSrc} alt={alt || `${name} full size deliverable preview`} />
          </div>
        </div>
      )}
    </>
  )
}

export function ExamplePrompts({ prompts }: { prompts: string[] }) {
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null)
  const handleCopyPrompt = async (prompt: string, idx: number) => {
    if (!(await copyPluginText(prompt, 'example_prompt', idx))) return
    setCopiedIdx(idx)
    window.setTimeout(() => {
      setCopiedIdx((curr) => (curr === idx ? null : curr))
    }, 2000)
  }

  return (
    <>
      <span className="pl-sr-only" aria-live="polite">
        {copiedIdx !== null ? 'Prompt copied to clipboard.' : ''}
      </span>
      <div className="pl-prompts-list">
        {prompts.map((prompt, idx) => {
          const isCopied = copiedIdx === idx
          return (
            <button
              key={prompt}
              type="button"
              className="pl-prompt-row"
              onClick={() => handleCopyPrompt(prompt, idx)}
            >
              <span className="pl-prompt-text">{prompt}</span>
              <span className={`pl-prompt-copy${isCopied ? ' copied' : ''}`}>
                {isCopied ? <CheckIcon size={14} /> : <CopyIcon size={14} />}
                {isCopied ? 'Copied' : 'Copy'}
              </span>
            </button>
          )
        })}
      </div>
    </>
  )
}
