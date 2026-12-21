import { NextSteps } from '../NextSteps'
import { getPageMotion, getPrototypePage } from '@/lib/site/prototype/pages'
import { exampleBySlug, libraryCover } from '@/lib/site/usecase-library-examples'
import { cardOutputs } from '../usecase-library/card-outputs'
import { PrototypeEffects } from './PrototypeEffects'
import { OfficialUseCasesGallery } from '../official/OfficialUseCasesGallery'

// Send just the three previews to the gallery. The full catalogue stays on the server.
function playbookPicks() {
  return [
    {
      slug: 'rfp-compliance-matrix',
      title: 'RFP compliance matrix',
      task: 'Match each requirement to evidence and list open questions for the buyer.',
    },
    {
      slug: 'solution-proposal',
      title: 'Technical Proposal',
      task: 'Draft a proposal in your Word template and check it against the RFP.',
    },
    {
      slug: 'roi-calculator',
      title: 'ROI calculator',
      task: 'Turn a quote into an ROI model and a one-page summary for the buyer.',
    },
  ].map(({ slug, ...copy }) => {
    const item = exampleBySlug(slug)
    if (!item) throw new Error('Unknown playbook example ' + slug)
    return { ...copy, slug: item.slug, cover: libraryCover(item.slug), alt: item.alt, outputs: cardOutputs(item) }
  })
}

/** Only build-time reviewed local HTML is accepted, never CMS or request-supplied markup. */
export function PrototypePage({ route, className }: { route: string; className?: string }) {
  const page = getPrototypePage(route)
  if (!page) return null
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
        {route === '/use-cases' && <OfficialUseCasesGallery picks={playbookPicks()} />}
        <div
          className={
            nativeUseCases ? `prototype-page native-use-cases-faq ${page.bodyClass}` : undefined
          }
          dangerouslySetInnerHTML={{ __html: html }}
        />
        {route === '/privacy' && <NextSteps page="privacy" />}
        {route === '/terms' && <NextSteps page="terms" />}
        <PrototypeEffects
          key={route}
          motion={getPageMotion(page)}
          allowMultipleFaqs={route === '/faqs'}
        />
      </main>
    </div>
  )
}
