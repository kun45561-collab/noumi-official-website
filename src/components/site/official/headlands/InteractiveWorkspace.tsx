'use client'

import { useEffect, useRef } from 'react'
import { preload } from 'react-dom'

import { homeRuntime as runtime } from './runtime'

type HeroRoot = HTMLElement & { __noumiDispose?: () => void }
type HeroWindow = Window & { __noumiStart?: (node: HeroRoot) => void }

export function InteractiveWorkspace({ html }: { html: string }) {
  const container = useRef<HeroRoot>(null)
  preload(runtime, { as: 'script', fetchPriority: 'high' })
  // This texture is painted by a pseudo-element behind the first workspace.
  // Discover it with the HTML instead of waiting for all stylesheets.
  preload('/assets/home/headlands/grain.webp', { as: 'image', fetchPriority: 'high' })
  for (const font of ['/assets/home/headlands/newsreader-en.woff2', '/assets/fonts/font-8.woff2']) {
    preload(font, { as: 'font', type: 'font/woff2', crossOrigin: 'anonymous' })
  }

  useEffect(() => {
    const root = container.current
    if (!root) return

    const browser = window as HeroWindow
    if (browser.__noumiStart) browser.__noumiStart(root)
    let mounted = true
    const fallback = async () => {
      if (!mounted || root.__noumiDispose) return
      const { mountExamples } = await import('./examples')
      if (!mounted || root.__noumiDispose) return
      const stopExamples = mountExamples(root)
      root.__noumiDispose = () => {
        stopExamples()
        delete root.__noumiDispose
      }
    }
    const timer = root.__noumiDispose ? undefined : window.setTimeout(fallback, 800)
    return () => {
      mounted = false
      clearTimeout(timer)
      root.__noumiDispose?.()
    }
  }, [])

  return (
    <>
      <script async fetchPriority="high" src={runtime} />
      <section
        suppressHydrationWarning
        aria-labelledby="title"
        className="headlands-hero"
        ref={container}
        dangerouslySetInnerHTML={{ __html: html }}
      />
    </>
  )
}
