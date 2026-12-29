'use client'

import { useEffect, useRef } from 'react'

import { preload } from 'react-dom'
import markup from './markup.json'
import stories from './stories.json'
import { openingFrame } from './openingFrame'
import { productEntry } from './productEntry'
import { homeRuntime as runtime } from './runtime'
import './headlands.css'
import './workbench.css'

type HeroRoot = HTMLElement & { __noumiDispose?: () => void }
type HeroWindow = Window & { __noumiStart?: (node: HeroRoot) => void }

const entry = productEntry('/').replaceAll('&', '&amp;').replaceAll('"', '&quot;')
const hero = openingFrame(markup, stories).replaceAll('{{productEntry}}', () => entry)

export function OfficialHeadlandsHero() {
  const container = useRef<HeroRoot>(null)
  preload(runtime, { as: 'script', fetchPriority: 'high' })
  preload('/assets/home/headlands/Newsreader.woff2', {
    as: 'font',
    type: 'font/woff2',
    crossOrigin: 'anonymous',
  })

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
        dangerouslySetInnerHTML={{ __html: hero }}
      />
    </>
  )
}
