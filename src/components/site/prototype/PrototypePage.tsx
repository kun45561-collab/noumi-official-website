import { NextSteps } from '../NextSteps'
import { PrototypeFrame } from './PrototypeFrame'
import { exampleBySlug, libraryCover } from '@/lib/site/usecase-library-examples'
import { cardOutputs } from '../usecase-library/card-outputs'
import { OfficialUseCasesGallery } from '../official/OfficialUseCasesGallery'

// Send just the three previews to the gallery. The full catalogue stays on the server.
function playbookPicks() {
  return [
    {
      slug: 'rfp-compliance-matrix',
      title: 'RFP Compliance Matrix',
      task: 'Check which requirements you can meet, flag product gaps, and record questions for the buyer.',
    },
    {
      slug: 'solution-proposal',
      title: 'Technical Proposal',
      task: 'Turn confirmed requirements into a Word proposal and document the exceptions the buyer still needs to review.',
    },
    {
      slug: 'roi-calculator',
      title: 'ROI Calculator',
      task: 'Turn a quote into an Excel ROI model and a one-page summary for the buyer. Keep capacity gains separate from cash savings.',
    },
  ].map(({ slug, ...copy }) => {
    const item = exampleBySlug(slug)
    if (!item) throw new Error('Unknown playbook example ' + slug)
    return {
      ...copy,
      slug: item.slug,
      cover: libraryCover(item.slug),
      alt: item.alt,
      outputs: cardOutputs(item),
    }
  })
}

export function PrototypePage({ route, className }: { route: string; className?: string }) {
  return (
    <PrototypeFrame
      route={route}
      className={className}
      after={
        route === '/privacy' ? (
          <NextSteps page="privacy" />
        ) : route === '/terms' ? (
          <NextSteps page="terms" />
        ) : null
      }
    >
      {route === '/use-cases' && <OfficialUseCasesGallery picks={playbookPicks()} />}
    </PrototypeFrame>
  )
}
