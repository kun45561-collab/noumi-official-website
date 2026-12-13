'use client'

import Link from 'next/link'
import { useEffect, useRef } from 'react'
import styles from './library.module.css'

type Filter = { slug: string; href: string; label: string; count: number }

export function FilterDisclosure({ filter, filters }: { filter: Filter; filters: Filter[] }) {
  const disclosure = useRef<HTMLDetailsElement>(null)
  const summary = useRef<HTMLElement>(null)
  const focusAfterNavigation = useRef(false)
  useEffect(() => {
    if (disclosure.current) disclosure.current.open = false
    if (focusAfterNavigation.current) summary.current?.focus()
    focusAfterNavigation.current = false
  }, [filter.slug])
  return (
    <details
      className={styles.filterDisclosure}
      ref={disclosure}
      onKeyDown={(event) => {
        if (event.key !== 'Escape') return
        event.currentTarget.open = false
        summary.current?.focus()
      }}
    >
      <summary
        ref={(node) => {
          summary.current = node
        }}
      >
        <span>{filter.slug === 'all' ? 'All categories' : filter.label}</span>
        <span className={styles.filterCount}>{filter.count}</span>
      </summary>
      <nav aria-label="Use case categories">
        {filters.map(({ slug, href, label, count }) => (
          <Link
            href={href}
            aria-current={slug === filter.slug ? 'page' : undefined}
            key={slug}
            onClick={(event) => {
              if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
              if (disclosure.current) disclosure.current.open = false
              focusAfterNavigation.current = slug !== filter.slug
              summary.current?.focus()
            }}
          >
            {label} <span className={styles.filterCount}>{count}</span>
          </Link>
        ))}
      </nav>
    </details>
  )
}
