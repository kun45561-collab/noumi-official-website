import type { ReactNode } from 'react'
import { getPageMotion, getPrototypePage } from '@/lib/site/prototype/pages'
import { PrototypeEffects } from './PrototypeEffects'
import { MissingPageEffects } from './MissingPageEffects'

/** Only build-time reviewed local HTML is accepted, never CMS or request-supplied markup. */
export function PrototypeFrame({ route, className, children, after }: {
  route: string
  className?: string
  children?: ReactNode
  after?: ReactNode
}) {
  const page = getPrototypePage(route)
  if (!page) return null
  const Effects = route === '/not-found' ? MissingPageEffects : PrototypeEffects
  const nativeUseCases = route === '/use-cases'
  const pageHtml =
    route === '/use-cases'
      ? page.html.slice(page.html.indexOf('<section class="regular-section bottom-space">'))
      : page.html
  // Reviewed legacy templates supplied their own closing band; the layout now owns it.
  const html = pageHtml.replace(
    /<section\b[^>]*class="[^"]*\bcta-section\b[^"]*"[^>]*>[\s\S]*?<\/section>/gi,
    '',
  )
  return (
    <div className="page-body">
      <noscript>
        <style>{`
          body:has(> div[hidden] > .page-body > :is(.prototype-page, .native-use-cases-page)) { display: flex; flex-direction: column; }
          body:has(> div[hidden] > .page-body > :is(.prototype-page, .native-use-cases-page)) .page-shell { display: contents; }
          body:has(> div[hidden] > .page-body > :is(.prototype-page, .native-use-cases-page)) .site-header { order: 1; }
          body > div[hidden]:has(> .page-body > :is(.prototype-page, .native-use-cases-page)) { display: block !important; order: 2; }
          body:has(> div[hidden] > .page-body > :is(.prototype-page, .native-use-cases-page)) .site-footer { order: 3; }
        `}</style>
      </noscript>
      <main
        className={[
          nativeUseCases ? 'native-use-cases-page' : `prototype-page ${page.bodyClass}`,
          className,
        ]
          .filter(Boolean)
          .join(' ')}
        data-prototype-source={page.file}
      >
        {children}
        <div
          className={
            nativeUseCases ? `prototype-page native-use-cases-faq ${page.bodyClass}` : undefined
          }
          dangerouslySetInnerHTML={{ __html: html }}
        />
        {after}
        <Effects
          key={route}
          motion={getPageMotion(page)}
          allowMultipleFaqs={route === '/faqs'}
        />
      </main>
    </div>
  )
}
