'use client'

import { useEffect, useRef, useState } from 'react'

// The server render and reduced-motion view show the finished example.
// Only the pieces keyed by run replay. Controls keep their focus.
export function useDemo(initial = 0) {
  const root = useRef<HTMLElement>(null)
  const [{ index, run }, select] = useState({ index: initial, run: 0 })
  useEffect(() => {
    const element = root.current
    if (!element || !window.IntersectionObserver) return
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return
        element.dataset.entered = 'true'
        observer.disconnect()
      },
      { threshold: 0.35 },
    )
    observer.observe(element)
    return () => observer.disconnect()
  }, [])
  function choose(next: number) {
    if (root.current) root.current.dataset.entered = 'true'
    select((previous) => ({ index: next, run: previous.run + 1 }))
  }
  return { root, index, run, choose }
}
