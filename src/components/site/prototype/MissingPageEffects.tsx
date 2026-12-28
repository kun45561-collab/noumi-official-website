'use client'

import dynamic from 'next/dynamic'

// App Router includes the 404 boundary in successful page responses. Split
// its effects and CSS at the client boundary, retaining SSR for an actual 404.
export const MissingPageEffects = dynamic(() => import('./MissingPageMotion'))
