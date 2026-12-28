import type { Metadata } from 'next'
import Link from 'next/link'
import '@/components/site/free-library/free-library.css'

export const metadata: Metadata = {
  title: 'Resource not found',
  description: 'Browse the Free Library for templates, guides and examples.',
  alternates: null,
  openGraph: null,
  twitter: null,
  robots: { index: false, follow: false },
}

export default function ResourceNotFound() {
  return (
    <main className="fl-page fl-missing" data-free-library="missing">
      <div className="fl-shell">
        <h1>Resource not found</h1>
        <p>This link may be out of date. Search the Free Library for the file you need.</p>
        <Link prefetch={false} className="fl-btn fl-btn-primary" href="/resources">
          Back to Free Library
        </Link>
      </div>
    </main>
  )
}
