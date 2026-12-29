import { pageGraph } from '@/lib/site/page-evidence'
import { createManagedMetadata, getManagedJsonLd } from '@/lib/site/managed-settings'
import Image from 'next/image'
import Link from 'next/link'

import { OfficialHeadlandsHero } from '@/components/site/official/headlands/OfficialHeadlandsHero'
import { Deliverables } from '@/components/site/official/Deliverables'
import { WorkflowCards } from '@/components/site/official/WorkflowCards'
import { ExpertiseCards } from '@/components/site/official/ExpertiseCards'
import { ProjectCapabilities } from '@/components/site/official/headlands/ProjectCapabilities'
import { OfficialIntroVideo } from '@/components/site/official/OfficialIntroVideo'
import { OfficialSecurityVisual } from '@/components/site/official/OfficialSecurityVisual'
import {
  TemplateWall,
  CustomerReviews,
  previewPalette,
} from '@/components/site/official/home-library/HomeLibrary'
import { StructuredData } from '@/components/site/StructuredData'
import { INTRO_VIDEO_POSTER_PATH } from '@/lib/site/intro-video'
import { getResponsiveImage } from '@/lib/site/responsive-images'
import { HOME_INTRO_VIDEO_JSON_LD, HOME_JSON_LD } from '@/lib/site/json-ld'
import './homepage.css'
import './home-edition.css'

/** Homepage based on the approved design; only interactive islands hydrate. */
export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ palette?: string | string[] }>
}) {
  const palette = await previewPalette(searchParams)
  return (
    <>
      <StructuredData data={pageGraph('/', await getManagedJsonLd('/', HOME_JSON_LD))!} />
      <StructuredData data={HOME_INTRO_VIDEO_JSON_LD} />
      <main className="redesign-home" id="top">
        <OfficialHeadlandsHero />
        <OfficialIntroVideo />
        <section className="redesign-features" id="features">
          <div id="execution">
            <Deliverables />
          </div>
          <WorkflowCards />
          <ExpertiseCards />
          <ProjectCapabilities />
          <TemplateWall palette={palette} />
          <div className="redesign-shell redesign-feature-stack">
            <article className="redesign-feature security-feature" id="security">
              <div className="redesign-feature__copy">
                <h2>
                  At Noumi,
                  <br />
                  <span className="security-title-line">
                    privacy and <span className="security-title-accent">security</span>
                  </span>
                  <br />
                  are in our DNA.
                </h2>
                <p>
                  With end-to-end encryption in Noumi, your files and tasks are secured with an
                  isolated container.
                  <br />
                  Only you and the person you shared with can have access to them, and no one else,
                  not even Noumi.
                </p>
                <div className="security-assurance">
                  <Image
                    unoptimized
                    alt=""
                    className="security-assurance__shield"
                    decoding="async"
                    height={60}
                    loading="lazy"
                    src="/assets/homepage/security-compliance-shield.webp"
                    width={60}
                  />
                  <div>
                    <div className="security-assurance__label">
                      <span>SOC 2 Type II</span>{' '}
                      <span className="security-assurance__status">compliant</span>
                    </div>
                    <Link className="security-learn-more" href="/security">
                      <span>Learn more</span>
                      <svg aria-hidden="true" viewBox="0 0 24 24" fill="none">
                        <path
                          d="m9 5 7 7-7 7"
                          stroke="currentColor"
                          strokeWidth="2.5"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    </Link>
                  </div>
                </div>
              </div>
              <OfficialSecurityVisual />
            </article>
          </div>
        </section>
        <CustomerReviews palette={palette} />
      </main>
    </>
  )
}

export function generateMetadata() {
  return createManagedMetadata({
    pathname: '/',
    title: 'Noumi.ai | Specialized AI for Professional Work',
    description:
      'Noumi brings expert execution and guidance to your work. Analyze requirements, verify information, and deliver professional proposals, quotes and more.',
    image: getResponsiveImage(INTRO_VIDEO_POSTER_PATH)?.fallback ?? INTRO_VIDEO_POSTER_PATH,
  })
}
