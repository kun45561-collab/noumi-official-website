import Link from 'next/link'
import { IconArrow } from '@/components/site/free-library/icons'
import { featureCards, featureQuestions } from '@/lib/site/feature-hub'
import { OFFICIAL_JSON_LD_PAGE_META } from '@/lib/site/json-ld'
import { createManagedMetadata } from '@/lib/site/managed-settings'
import {
  OFFICIAL_PRODUCT_AUTH_TARGET_PATH,
  OFFICIAL_PRODUCT_AUTH_URL,
} from '@/lib/site/official-site'
import '@/components/site/library-chrome.css'
import '@/components/site/free-library/free-library.css'
import { OutputPreview } from './OutputPreview'
import styles from './hub.module.css'

export async function generateMetadata() {
  const meta = await createManagedMetadata(OFFICIAL_JSON_LD_PAGE_META.features)
  return { ...meta, robots: meta.robots ?? { index: true, follow: true } }
}

const tasks = [
  [
    'Capture discovery calls',
    'Transcribe recordings, identify speakers and turn decisions into meeting notes and action items.',
  ],
  [
    'Research a customer',
    'Combine published information with account files in a brief that cites its sources.',
  ],
  [
    'Extract requirements',
    'Read spreadsheets and RFPs to build a structured list of requirements, owners and evidence gaps.',
  ],
  [
    'Draft proposals',
    'Use an approved template to write a proposal, executive summary or technical report.',
  ],
  [
    'Convert documents',
    'Move content from a PDF into an editable document or turn a spreadsheet into a report.',
  ],
  [
    'Track open questions',
    'Create a tracker for unanswered questions, review owners and due dates.',
  ],
  [
    'Organize project files',
    'Review a suggested folder structure, then approve the changes to your workspace.',
  ],
  ['Reuse your standards', 'Turn your team’s review checklist into a skill for future projects.'],
]

const workflow = [
  [
    'Share the buyer’s request',
    'A buyer asks for SAML sign-on and automatic user provisioning. Add the RFP and your security guide to the project.',
  ],
  [
    'Check each claim',
    'Noumi separates the two requirements. Section 2 confirms SAML, but the guide offers no evidence of SCIM provisioning. That row stays open for engineering.',
  ],
  [
    'Carry the review forward',
    'Ask Noumi to cite a source for every supported claim. Save the rule as a skill and apply it to the next bid.',
  ],
]

export default function FeaturesPage() {
  return (
    <main className={'fl-page ' + styles.hub}>
      <section className={'fl-hero ' + styles.hero} aria-labelledby="features-title">
        <div className={'fl-shell ' + styles.intro}>
          <div className="fl-hero-copy">
            <h1 id="features-title">Specialized AI agent built for serious work</h1>
            <p className="fl-lead">
              Turn customer calls, RFPs and product documentation into compliance matrices,
              proposals and presentations with Noumi.
            </p>
            <div className={styles.actions}>
              <a
                className="fl-btn fl-btn-primary"
                href={OFFICIAL_PRODUCT_AUTH_URL}
                data-analytics-event="official_cta_clicked"
                data-analytics-cta-id="features_hero_try_free"
                data-analytics-placement="hero"
                data-analytics-target-path={OFFICIAL_PRODUCT_AUTH_TARGET_PATH}
              >
                Try Noumi Free <IconArrow size={18} />
              </a>
              <a className={styles.how} href="#how-it-works">
                See how it works <IconArrow />
              </a>
            </div>
          </div>
          <OutputPreview />
        </div>
      </section>
      <div className="fl-shell">
        <section className={styles.section} aria-labelledby="capabilities">
          <h2 id="capabilities">What sets Noumi apart</h2>
          <div className={styles.cards}>
            {featureCards.map((card) => (
              <Link
                key={card.href}
                href={card.href}
                prefetch={false}
                className={styles.card}
                aria-label={'Explore ' + card.label}
              >
                <div className={styles.art}>
                  <img
                    width={800}
                    height={446}
                    src={'/assets/features/' + card.image + '.webp'}
                    alt={card.alt}
                    loading="lazy"
                    decoding="async"
                  />
                </div>
                <h3>
                  {card.label} <IconArrow size={20} />
                </h3>
                <p>{card.description}</p>
              </Link>
            ))}
          </div>
        </section>
        <section className={styles.section} aria-labelledby="tasks">
          <div className={styles.heading}>
            <h2 id="tasks">From raw inputs to finished work</h2>
            <Link className={styles.textLink} href="/resources" prefetch={false}>
              Browse the Free Library <IconArrow />
            </Link>
          </div>
          <div className={styles.tasks}>
            {tasks.map(([title, copy]) => (
              <div key={title}>
                <h3>{title}</h3>
                <p>{copy}</p>
              </div>
            ))}
          </div>
        </section>
        <section className={styles.workflow} id="how-it-works" aria-labelledby="walkthrough">
          <div>
            <h2 id="walkthrough">How Noumi reviews an RFP</h2>
            <Link
              href="/use-cases-library/rfp-compliance-matrix"
              className="fl-btn fl-btn-secondary"
              prefetch={false}
            >
              View the RFP example <IconArrow />
            </Link>
          </div>
          <ol>
            {workflow.map(([title, copy]) => (
              <li key={title}>
                <h3>{title}</h3>
                <p>{copy}</p>
              </li>
            ))}
          </ol>
        </section>
        <section className={'fl-sec ' + styles.faq} aria-labelledby="questions">
          <h2 id="questions">Frequently asked questions</h2>
          <div className="fl-faq">
            {featureQuestions.map(({ question, answer }) => (
              <details key={question}>
                <summary>{question}</summary>
                <p>{answer}</p>
              </details>
            ))}
          </div>
        </section>
      </div>
    </main>
  )
}
