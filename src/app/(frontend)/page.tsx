import { pageGraph } from '@/lib/site/page-evidence'
import { createManagedMetadata, getManagedJsonLd } from '@/lib/site/managed-settings'
import { BASIC_MONTHLY_CREDITS } from '@/lib/site/pricing-plans'
import Link from 'next/link'

import { OfficialDeliverableShowcase } from '@/components/site/official/OfficialDeliverableShowcase'
import { OfficialHeroImage } from '@/components/site/official/OfficialHeroImage'
import { OfficialIntroVideo } from '@/components/site/official/OfficialIntroVideo'
import { OfficialSecurityVisual } from '@/components/site/official/OfficialSecurityVisual'
import { HomeUseCasesGallery } from '@/components/site/official/home-usecases/HomeUseCasesGallery'
import { StructuredData } from '@/components/site/StructuredData'
import { HOME_ASSETS } from '@/lib/site/homepage-assets'
import { INTRO_VIDEO_POSTER_PATH } from '@/lib/site/intro-video'
import { getResponsiveImage } from '@/lib/site/responsive-images'
import { HOME_INTRO_VIDEO_JSON_LD, HOME_JSON_LD } from '@/lib/site/json-ld'
import {
  OFFICIAL_PRODUCT_AUTH_TARGET_PATH,
  OFFICIAL_PRODUCT_AUTH_URL,
} from '@/lib/site/official-site'
import './homepage.css'

function HomeDetailLink({ href, children }: { href: string; children: string }) {
  return (
    <Link className="home-detail-link" href={href}>
      <span>{children}</span>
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
  )
}

function HomeCTA({ placement }: { placement: 'hero' | 'cta_band' }) {
  return (
    <Link
      className="noumi-modern-cta"
      href={OFFICIAL_PRODUCT_AUTH_URL}
      data-analytics-cta-id={placement === 'hero' ? 'home_hero_try_free' : 'home_band_try_free'}
      data-analytics-event="official_cta_clicked"
      data-analytics-placement={placement}
      data-analytics-target-path={OFFICIAL_PRODUCT_AUTH_TARGET_PATH}
    >
      Try Noumi Free
    </Link>
  )
}

/** Homepage based on the approved design; only interactive islands hydrate. */
export default async function HomePage() {
  return (
    <>
      <StructuredData data={pageGraph('/',await getManagedJsonLd('/', HOME_JSON_LD))!} />
      <StructuredData data={HOME_INTRO_VIDEO_JSON_LD} />
      <link rel="preload" as="image" href={HOME_ASSETS.heroImage} fetchPriority="high" />
      <main className="redesign-home" id="top">
        <section className="redesign-hero">
          <div className="redesign-shell">
            <div className="redesign-hero__media">
              <OfficialHeroImage />
              <div className="redesign-hero__content">
                <h1>
                  <span className="redesign-hero__title-main">
                    <span className="hero-slogan-lead">From complex requirements to</span>
                    <span className="hero-slogan-result">Deliverables you can trust.</span>
                  </span>
                </h1>
                <p className="redesign-hero__copy">
                  The trustworthy AI teammate for
                  <br />
                  presales &amp; solution consultants.
                </p>
                <HomeCTA placement="hero" />
              </div>
            </div>
          </div>
        </section>
        <OfficialIntroVideo />
        <section className="redesign-features" id="features">
          <div className="redesign-shell redesign-feature-stack">
            <article className="redesign-feature expertise-showcase" id="expertise">
              <div className="redesign-feature__copy">
                <h2>
                  Specialist-Level
                  <br />
                  Expertise
                </h2>
                <p>
                  An AI agent with specialist skills for complex Solutions Engineering and Business
                  Analysis work.
                </p>
                <div className="home-detail-divider">
                  <HomeDetailLink href="/compare">What sets Noumi apart?</HomeDetailLink>
                </div>
              </div>
              <OfficialDeliverableShowcase />
            </article>
            <article className="redesign-feature">
              <div className="redesign-feature__copy">
                <h2>
                  Full Project
                  <br />
                  Knowledge
                </h2>
                <p>
                  An AI agent that organizes your files, recordings, emails, and CRM into a complete
                  picture of every project, then searches your company knowledge to create
                  customer-ready materials grounded in facts.
                </p>
              </div>
              <div className="redesign-feature__visual">
                <img
                  src={HOME_ASSETS.knowledge}
                  srcSet={`${HOME_ASSETS.knowledgeMobile} 800w, ${HOME_ASSETS.knowledge} 1600w`}
                  sizes="(max-width: 900px) calc(100vw - 72px), (max-width: 1504px) 63vw, 940px"
                  alt="Noumi Agent Training: connect your tools and equip your agent with project knowledge"
                  width={1600}
                  height={916}
                  loading="lazy"
                  decoding="async"
                />
              </div>
            </article>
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
                <div className="security-assurance home-detail-divider">
                  <img
                    alt="SOC 2 Type II compliance shield"
                    aria-hidden="true"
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
                    <HomeDetailLink href="/security">Learn more</HomeDetailLink>
                  </div>
                </div>
              </div>
              <OfficialSecurityVisual />
            </article>
          </div>
        </section>
        <section className="redesign-use-cases" id="use-cases" aria-labelledby="home-deliverables-title">
          <div className="redesign-shell">
            <HomeUseCasesGallery />
          </div>
        </section>
        <p className="home-plan-note">
          Start with <Link href="/pricing">Noumi Basic</Link> for free. Get {BASIC_MONTHLY_CREDITS} credits per month.
          {' '}<Link href="/use-cases-library/rfp-compliance-matrix">See an RFP compliance matrix example</Link>
        </p>
      </main>
    </>
  )
}

export function generateMetadata() {
  return createManagedMetadata({
    pathname: '/',
    title: 'Noumi | Trustworthy AI for Presales & Solution Consultants',
    description:
      'Turn complex RFPs, meeting notes and product documents into compliance matrices, technical proposals and presentations with Noumi for presales teams.',
    image: getResponsiveImage(INTRO_VIDEO_POSTER_PATH)?.fallback ?? INTRO_VIDEO_POSTER_PATH,
  })
}
