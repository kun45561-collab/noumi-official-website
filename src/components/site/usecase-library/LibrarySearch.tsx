'use client'

import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { useEffect, useRef, useSyncExternalStore, type ReactNode } from 'react'
import type { LibraryCard } from './LibraryCardGrid'
import { CountedLibraryCards } from './LibraryViews'
import { FilterDisclosure } from './FilterDisclosure'
import styles from './library.module.css'

export type SearchCard = LibraryCard & { terms: string }
type Filter = { slug: string; href: string; label: string; members: string[] }
const normalize = (value: string) =>
  value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
const synonyms: Record<string, string> = {
  rp: 'rfp',
  rfps: 'rfp',
  decks: 'deck',
  slides: 'deck',
  powerpoint: 'presentation',
  ppt: 'presentation',
  pptx: 'presentation',
}

const searchChanged = 'noumi:library-search-changed'

function readSearch() {
  return window.location.search.slice(1)
}

function subscribeToSearch(onChange: () => void) {
  window.addEventListener(searchChanged, onChange)
  window.addEventListener('popstate', onChange)
  return () => {
    window.removeEventListener(searchChanged, onChange)
    window.removeEventListener('popstate', onChange)
  }
}

function setSearch(next: string) {
  const url = new URL(window.location.href)
  url.searchParams.delete('scope')
  if (next) url.searchParams.set('q', next)
  else url.searchParams.delete('q')
  if (url.href === window.location.href) return
  window.history.replaceState(window.history.state, '', url)
  window.dispatchEvent(new Event(searchChanged))
}

export function LibrarySearch({
  cards,
  filters,
  active,
  children,
}: {
  cards: SearchCard[]
  filters: Filter[]
  active: string
  children: ReactNode
}) {
  const searchParams = useSearchParams()
  // Native replaceState and Next navigation must supply the same snapshot for q and scope.
  const search = useSyncExternalStore(subscribeToSearch, readSearch, () => searchParams.toString())
  const params = new URLSearchParams(search)
  const query = params.get('q') ?? ''
  useEffect(() => {
    // Next.js writes the address bar after rendering a category navigation.
    window.dispatchEvent(new Event(searchChanged))
  }, [searchParams])
  const input = useRef<HTMLInputElement>(null)
  const firstSync = useRef(true)
  useEffect(() => {
    const field = input.current
    if (!field) return
    // Preserve a search entered while the server-rendered page was becoming interactive.
    if (firstSync.current) {
      firstSync.current = false
      if (field.value !== field.defaultValue && field.value !== query) {
        setSearch(field.value)
        return
      }
    }
    if (field.value !== query) field.value = query
  }, [query])
  const searching = query.trim().length > 0
  // Typing always searches the full library. A category click can then narrow those results.
  const activeCategory = searching && params.get('scope') !== 'category' ? 'all' : active
  const terms = normalize(query).split(' ').filter(Boolean)
  const found = cards.filter((card) => {
    if (!searching) return true
    const haystack = normalize([card.title, card.description, ...card.tags, card.terms].join(' '))
    return terms.every(
      (term) => haystack.includes(term) || (synonyms[term] && haystack.includes(synonyms[term])),
    )
  })
  const results = new Set(found.map((card) => card.slug))
  const categories = filters.map(({ label, slug, href, members }) => ({
    label,
    slug,
    count: slug === 'all' ? results.size : members.filter((id) => results.has(id)).length,
    href: searching
      ? href + '?q=' + encodeURIComponent(query.trim()) + (slug === 'all' ? '' : '&scope=category')
      : href,
  }))
  const currentCategory = categories.find((filter) => filter.slug === activeCategory)
  const selected = filters.find((filter) => filter.slug === activeCategory)
  const matches = !selected || selected.slug === 'all'
    ? found
    : found.filter((card) => selected.members.includes(card.slug))
  return (
    <>
      <section className={styles.tools} aria-label="Find a use case">
        <form
          className={styles.search}
          role="search"
          onSubmit={(event) => {
            event.preventDefault()
            input.current?.focus()
          }}
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.7"
            width="22"
            height="22"
            aria-hidden="true"
          >
            <circle cx="10.5" cy="10.5" r="6.75" />
            <path d="m15.6 15.6 5 5" />
          </svg>
          <label className={styles.sr} htmlFor="library-search">
            Search all use cases
          </label>
          <input
            ref={input}
            id="library-search"
            name="q"
            type="search"
            autoComplete="off"
            defaultValue={query}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search all use cases"
          />
          {query && (
            <button
              type="button"
              onClick={() => {
                setSearch('')
                input.current?.focus()
              }}
              aria-label="Clear search"
            >
              ×
            </button>
          )}
          <noscript>
            <button type="submit">Search</button>
          </noscript>
        </form>
        <nav className={styles.filters} aria-label="Filter use cases by category">
          {categories.map((f) => (
            <Link
              key={f.slug}
              href={f.href}
              aria-current={f.slug === activeCategory ? 'page' : undefined}
            >
              {f.label} <span className={styles.filterCount}>{f.count}</span>
            </Link>
          ))}
        </nav>
        {currentCategory && <FilterDisclosure filter={currentCategory} filters={categories} />}
        <span className={styles.sr} role="status">
          {matches.length} matching use cases
        </span>
      </section>
      {matches.length ? (
        <CountedLibraryCards cards={matches} label="Use cases" eagerCount={3} />
      ) : (
        <div className={styles.empty}>
          <h2>No matching use cases</h2>
          <p>Try a deliverable name such as RFP or deck.</p>
          {query && (
            <button
              type="button"
              onClick={() => {
                setSearch('')
                input.current?.focus()
              }}
            >
              Clear search
            </button>
          )}
        </div>
      )}
      {!searching && children}
    </>
  )
}
