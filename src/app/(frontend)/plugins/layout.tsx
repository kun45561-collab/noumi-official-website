import type { Metadata } from 'next'
import type { ReactNode } from 'react'

// Valid pages provide their own metadata. Let Next add the sole noindex tag on a 404.
export const metadata: Metadata = {
  title: 'Plugin not found | Noumi',
  alternates: null,
  description: null,
  openGraph: null,
  robots: null,
  twitter: null,
}

export default function PluginsLayout({ children }: { children: ReactNode }) {
  return children
}
