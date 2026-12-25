import type { CSSProperties } from 'react'
import Link from 'next/link'

import {
  assetFor,
  bySlug,
  collection,
  resources,
  root,
  scenarioFor,
  scenarioResources,
} from '@/lib/site/free-library'
import type { CrossClusterLink } from '@/lib/site/plugins-catalog'
import { exampleBySlug, libraryCover, USECASE_EXAMPLES } from '@/lib/site/usecase-library-examples'
import { PRESALES_PLAYBOOK_PATH, USECASE_LIBRARY_PATH } from '@/lib/site/usecase-library-routes'

import { coverCandidates } from '../usecase-library/LibraryCardGrid'
import './RelatedLibraryCards.css'

type Preview = {
  src: string
  srcSet?: string
  tint?: string
  presentation?: 'framed' | 'diagram'
}

const fullCasePreviews: Partial<Record<string, string>> = {
  'bpmn-swimlane-diagram': '/assets/usecases-gallery/assets/cases/bpmn-lead-governance.png',
  'go-no-go-recommendation':
    '/assets/se-use-cases/assets/previews/pages/astervale_go_no_go_recommendation-page-01.webp',
  'meeting-follow-up-action-plan': '/assets/se-use-cases/assets/previews/pages/case-12-0-p01.webp',
  'solution-proposal': '/assets/plugins/proposal16.webp',
}

function casePreview(slug: string): Preview {
  const fullPreview = fullCasePreviews[slug]
  if (fullPreview) return { src: fullPreview }
  const src = libraryCover(slug)
  return { src, srcSet: coverCandidates(src), presentation: 'framed' }
}

const articlePreviews: Record<string, Preview> = {
  '/blog/how-to-conduct-change-impact-analysis-with-ai': casePreview('requirement-change-impact'),
  '/blog/requirements-traceability-rfp-to-contract': casePreview('requirements-consistency-check'),
  '/blog/noumi-telegram-integration': {
    src: '/assets/blog/noumi-telegram-integration-demo-poster.a6af7fdb02.webp',
    tint: '#dcebf4',
  },
}

function previewFor(href: string, destinations: string[]): Preview | undefined {
  if (href in articlePreviews) return articlePreviews[href]

  if (href === PRESALES_PLAYBOOK_PATH) {
    return {
      src: '/assets/usecases-gallery/assets/cases/architecture-network-topology.svg',
      tint: '#e5dff0',
      presentation: 'diagram',
    }
  }

  if (href === USECASE_LIBRARY_PATH || href.startsWith(USECASE_LIBRARY_PATH + '/')) {
    const slug = href.slice(USECASE_LIBRARY_PATH.length + 1)
    const example =
      exampleBySlug(slug) ??
      USECASE_EXAMPLES.find(
        (candidate) =>
          (!slug || candidate.category === slug || candidate.alsoIn.includes(slug)) &&
          !destinations.includes(USECASE_LIBRARY_PATH + '/' + candidate.publicSlug),
      )
    if (example) return casePreview(example.slug)
  }

  if (href === root || href.startsWith(root + '/')) {
    const slug = href.slice(root.length + 1)
    const listing = Object.values(collection).find((item) => item.path === href)
    const picks = listing
      ? resources.filter((item) => listing.kinds.includes(item.kind))
      : scenarioResources(slug)
    const rank = (item: (typeof resources)[number]) =>
      listing ? (href === root ? item.hero : item.typeHero) : item.stageHero
    const resource =
      bySlug(slug) ??
      picks
        .filter(
          (item) => item.cover && rank(item) && !destinations.includes(root + '/' + item.slug),
        )
        .sort((a, b) => Number(rank(a)) - Number(rank(b)))[0]
    if (resource?.cover) {
      const firstPage = resource.coverOrient === 'portrait' ? resource.pages[0] : undefined
      const src = assetFor(firstPage ?? resource.cover)
      const srcSet = src.endsWith('/cover.webp')
        ? [240, 480, 800, 1200]
            .map(
              (width) =>
                (width === 1200 ? src : src.replace('cover.webp', 'cover-' + width + '.webp')) +
                ' ' +
                width +
                'w',
            )
            .join(', ')
        : undefined
      return { src, srcSet, tint: scenarioFor(resource).tint }
    }
  }
}

export function RelatedLibraryCards({ links }: { links: CrossClusterLink[] }) {
  if (!links.length) return null
  const destinations = links.map(({ href }) => href)

  return (
    <section className="pl-library-links" aria-labelledby="related-library-title">
      <div className="pl-group-head">
        <h2 id="related-library-title">Related templates &amp; case studies</h2>
      </div>
      <ul className="pl-library-grid">
        {links.map(({ href, label, kind }) => {
          const preview = previewFor(href, destinations)
          return (
            <li key={href}>
              <Link href={href} prefetch={false}>
                {preview && (
                  <div
                    className="pl-library-cover"
                    data-presentation={preview.presentation}
                    style={
                      preview.tint ? ({ '--cover-tint': preview.tint } as CSSProperties) : undefined
                    }
                  >
                    <div className="pl-library-sheet">
                      {/* Use the library's existing responsive exports. */}
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={preview.src}
                        srcSet={preview.srcSet}
                        sizes="(max-width: 640px) 34vw, (max-width: 1200px) 26vw, 328px"
                        alt={label + (kind === 'Playbook' ? ' workflow preview' : ' preview')}
                        loading="lazy"
                        decoding="async"
                      />
                    </div>
                  </div>
                )}
                <div className="pl-library-caption">
                  <span>{kind}</span>
                  <h3>{label}</h3>
                </div>
              </Link>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
