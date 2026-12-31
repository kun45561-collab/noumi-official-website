import { Supplements } from '@/components/site/free-library/FreeLibraryPage'
import { supplementFor } from '@/lib/site/free-library-supplements'
import Link from 'next/link'
import Image from 'next/image'
import { detailSchema, resourceMeta, type Resource } from '@/lib/site/free-library'
import { StructuredData } from '@/components/site/StructuredData'
import { OFFICIAL_SITE_URL } from '@/lib/site/official-site'
import {
  DownloadFeedback,
  ResourceAction,
  ResourceViewed,
} from '@/components/site/free-library/FreeLibraryControls'
import { IconDownload } from '@/components/site/free-library/icons'
import '@/components/site/library-chrome.css'
import '@/components/site/free-library/free-library.css'
import styles from './checklist.module.css'

const slug = 'sales-demo-environment-checklist'
const item = { slug, stage: 'demo-storytelling', format: 'XLSX' } as const
const assets = '/assets/free-library/' + slug
const title = 'Sales Demo Environment Checklist'
const category = '/resources/demo-storytelling'

const preview = slug + '/example.webp'
const previewAlt =
  'Acme CRM checks. The chart failed, the CRM sync passed on retest, and the backup recording played. Maya approved the saved pipeline view.'
const lead =
  'Sales engineers can use this free Excel checklist to test a sales demo environment before a customer call. Enter the demo time, assign owners, and record each result. The workbook recommends whether to go live, use a verified fallback, or hold the demo.'
const intro =
  'The workbook includes a blank 12-point checklist and a completed example for a fictional Acme CRM demo.'
const howTitle = 'How to check your sales demo environment'
const limits =
  'A recording can show the workflow, but it cannot prove that a live integration works.'
const steps = [
  [
    'The day before',
    'Reserve the sandbox through cleanup. Sign in as the presenter, load synthetic deals, and confirm the build and feature flags. Test the restore point and agree on who will reset the data.',
  ],
  [
    '15 minutes before',
    'Open the account, change the deal stage, and refresh the pipeline. Compare the chart with the deals, check the last sync, and ask a teammate to verify the shared window and backup recording.',
  ],
  [
    'After the demo',
    "Restore the baseline, remove temporary records, and sign in again to check the next presenter's starting view. Record who will maintain the sandbox.",
  ],
]
const faq = [
  {
    q: 'How do I keep a shared sandbox clean between demos?',
    a: "Give each session a unique tag. Keep a baseline for each of your sales demo environments. Restore it, search for the last session's tag, and check the record count before handing over the sandbox.",
  },
  {
    q: 'What sample data should I prepare?',
    a: 'Start your demo sandbox setup checklist with one fictional account, a contact, and a deal you can move between stages. Add enough deals to produce a known total. Enter it under Expected Result so the presenter can spot a stale chart.',
  },
  {
    q: 'Can I continue if an integration goes offline?',
    a: "If the customer needs to see a live update, hold the demo until the integration passes a retest. For a noncritical step, record the failure, verify the alternate view with the presenter account, and get the lead's approval. Tell the customer when you switch to a recording.",
  },
]
const resource: Resource = {
  ...item,
  title,
  kind: 'template',
  sub: 'S02.1',
  featured: 0,
  hero: 0,
  metaTitle: title + ': 12 Checks in Excel | Noumi',
  metaDescription:
    'Download a free Excel checklist to verify sales demo access, sample data, integrations, and fallback plans before a live customer demo.',
  description: lead,
  intro,
  howTitle,
  limits,
  faq,
  inputs: ['Demo time and time zone', 'Demo lead', 'Backup demo link'],
  steps: steps.map(([phase, action]) => phase + '. ' + action),
  example: 'Acme CRM demo',
  body: '',
  file: slug + '/' + slug + '.xlsx',
  sheets: ['Checklist', 'Worked Example'],
  cover: preview,
  coverOrient: 'landscape',
  previewFormat: 'XLSX',
  previewFile: slug + '.xlsx',
  previewSheet: 'Worked Example',
  coverAlt: previewAlt,
  pages: [preview],
  pageAlts: [previewAlt],
  pageSizes: [[1862, 652]],
  inside: ['10 pre-demo checks', '2 cleanup checks'],
  source: null,
  skill: null,
  next: ['Technical demo storyboard', 'technical-demo-storyboard'],
  related: [],
  searchTerms: 'sales demo environment checklist, demo sandbox setup checklist',
  topic: 'sales demo environment readiness',
}
const schema = detailSchema(resource)
for (const entity of schema['@graph']) {
  if ('audience' in entity && entity.audience) {
    entity.audience.audienceType = 'Sales engineers'
  }
  if ('speakable' in entity && entity.speakable) {
    entity.speakable.cssSelector = [
      'h1',
      '.fl-lead',
      '#fl-what + p',
      '#fl-worked-example figcaption',
    ]
  }
}
const baseMetadata = resourceMeta(resource)
const image = {
  url: new URL(assets + '/example.png', OFFICIAL_SITE_URL).href,
  width: 1862,
  height: 652,
  alt: previewAlt,
}
export const metadata = {
  ...baseMetadata,
  openGraph: { ...baseMetadata.openGraph, images: [image] },
  twitter: { ...baseMetadata.twitter, images: [image] },
  robots: {
    index: new URL(OFFICIAL_SITE_URL).hostname === 'noumi.ai',
    follow: new URL(OFFICIAL_SITE_URL).hostname === 'noumi.ai',
  },
}

function Download({ placement }: { placement: 'detail' | 'file' }) {
  return (
    <ResourceAction
      item={item}
      action="download"
      placement={placement}
      className="fl-btn fl-btn-primary"
      href={assets + '/' + slug + '.xlsx'}
    >
      Download the Excel checklist <IconDownload />
    </ResourceAction>
  )
}

export default function SalesDemoEnvironmentChecklist() {
  return (
    <DownloadFeedback>
      <main
        className={`fl-page fl-detail ${styles.page}`}
        data-free-library="detail"
        data-resource-slug={slug}
        data-scenario={item.stage}
      >
        <StructuredData data={schema} />
        <ResourceViewed item={item} />
        <header className="fl-hero fl-detail-hero">
          <div className="fl-aura" aria-hidden="true" />
          <div className="fl-shell fl-crumb-row">
            <nav className="fl-crumb" aria-label="Breadcrumb">
              <span>
                <Link href="/resources">Free Library</Link>
              </span>
              <span>
                <span className="fl-crumb-sep" aria-hidden="true">
                  /
                </span>
                <Link href={category}>Demo &amp; prototypes</Link>
              </span>
              <span>
                <span className="fl-crumb-sep" aria-hidden="true">
                  /
                </span>
                <span aria-current="page">{title}</span>
              </span>
            </nav>
          </div>
          <div className="fl-shell fl-detail-head">
            <h1>{title}: Are You Ready to Go Live?</h1>
            <p className="fl-lead">{lead}</p>
            <div className="fl-actions">
              <Download placement="detail" />
              <a className="fl-btn fl-btn-secondary" href="#worked-example">
                See the worked example
              </a>
            </div>
            <dl className="fl-facts">
              <div>
                <dt>Format</dt>
                <dd>Excel (.xlsx)</dd>
              </div>
              <div>
                <dt>Worksheets</dt>
                <dd>Checklist + Worked Example</dd>
              </div>
              <div>
                <dt>Checks</dt>
                <dd>10 before, 2 after</dd>
              </div>
              <div>
                <dt>Price</dt>
                <dd>Free, no sign-up</dd>
              </div>
            </dl>
          </div>
        </header>
        <div className="fl-shell fl-detail-body">
          <section className={`fl-sec ${styles.example}`} id="worked-example">
            <h2 id="fl-what">What&apos;s included in the Excel checklist</h2>
            <p className={styles.intro}>
              {intro} Noumi, an AI workspace for presales teams, created the template. You can use
              it in Excel without a Noumi account.
            </p>
            <figure id="fl-worked-example" className="fl-proof">
              <div className="fl-stage-frame">
                <a
                  className="fl-window"
                  href={assets + '/example.png'}
                  target="_blank"
                  rel="noreferrer"
                  aria-label="Open the worked example at full size in a new tab"
                >
                  <Image
                    src={assets + '/example.webp'}
                    alt={previewAlt}
                    width={1862}
                    height={652}
                    unoptimized
                    priority
                  />
                </a>
              </div>
              <figcaption>
                <strong>Acme example.</strong> The CRM sync recovered, but the chart still showed
                $60,000 instead of $80,000. Maya approved the saved deal list for the 10:00 demo.{' '}
                <a href={assets + '/example.png'}>Enlarge the preview</a>
              </figcaption>
            </figure>
          </section>
          <article className={`fl-article ${styles.article}`}>
            <Supplements item={resource} extra={supplementFor(slug)} />
            <section className="fl-sec">
              <h2 id="fl-how">{howTitle}</h2>
              <p>
                Test the customer&apos;s workflow from the account you&apos;ll use in the meeting.
                On the Checklist tab, enter the time zone, demo lead, and backup link. Give every
                check an owner and a deadline.
              </p>
              <ol className="fl-numbered">
                {steps.map(([phase, action]) => (
                  <li key={phase}>
                    <div>
                      <strong>{phase}.</strong> {action}
                    </div>
                  </li>
                ))}
              </ol>
              <p>
                Compare <strong>Suggested Decision</strong> with the lead&apos;s{' '}
                <strong>Overall Decision</strong>. For N/A, record a reason and have the lead
                confirm it with a name and decision time. The two cleanup checks have separate
                deadlines and do not affect the start of the demo.
              </p>
            </section>
            <section className="fl-sec">
              <h2>What to do when a check fails</h2>
              <p>
                Hold the demo if any pre-demo check is still Pending, even a noncritical one. If a
                critical check fails, fix it and verify that it passes before you go live. {limits}
              </p>
              <table className={styles.decisions}>
                <caption>How to choose a demo decision</caption>
                <thead>
                  <tr>
                    <th scope="col">Decision</th>
                    <th scope="col">When to use it</th>
                    <th scope="col">Next action</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <th scope="row">Hold</th>
                    <td>
                      Any pre-demo check is Pending, a critical check has failed, or a fallback
                      still needs testing or approval.
                    </td>
                    <td>
                      Complete pending checks and retest any fixes. Reschedule if a critical step
                      still fails.
                    </td>
                  </tr>
                  <tr>
                    <th scope="row">Ready</th>
                    <td>All applicable pre-demo checks have passed.</td>
                    <td>Start the live demo.</td>
                  </tr>
                  <tr>
                    <th scope="row">Ready with Fallback</th>
                    <td>
                      No pre-demo checks are pending. All applicable critical checks pass, and the
                      lead has approved a tested fallback for each noncritical failure.
                    </td>
                    <td>Use the approved view or recording and explain the switch.</td>
                  </tr>
                </tbody>
              </table>
              <h3>Acme CRM walkthrough · 10:00 Los Angeles time</h3>
              <p>
                In this fictional example, the customer needs to see a live deal update. The team
                requires a successful sync within the past 15 minutes. Set the threshold for your
                own demo in Expected Result.
              </p>
              <dl className={styles.timeline}>
                <div>
                  <dt>09:42</dt>
                  <dd>
                    <strong>Hold the demo.</strong> Maya Chen sees that the last successful sync was
                    at 09:15, outside the 15-minute limit. She marks D09 as Fail and switches to a
                    previously checked deal list while she reconnects the integration.
                  </dd>
                </div>
                <div>
                  <dt>09:44</dt>
                  <dd>
                    <strong>Test the recording.</strong> Sam Lee confirms that a viewer can see and
                    hear all three steps without requesting access. D10 passes. The live sync is
                    still a blocker.
                  </dd>
                </div>
                <div>
                  <dt>09:47</dt>
                  <dd>
                    <strong>Retest the sync.</strong> Maya refreshes the CRM and sees the new deal
                    stage and a 09:46 sync. She changes D09 to Pass and records the retest time.
                    Without that update, Maya would have postponed the demo.
                  </dd>
                </div>
                <div>
                  <dt>09:50</dt>
                  <dd>
                    <strong>Verify the backup view.</strong> The chart still understates the
                    pipeline by $20,000. Maya confirms the saved Pipeline by Deal view totals
                    $80,000 and marks Fallback Verified? as Yes. D07 stays Fail.
                  </dd>
                </div>
                <div>
                  <dt>09:52</dt>
                  <dd>
                    <strong>Ready with Fallback.</strong> Maya signs off as demo lead. At 10:00 she
                    shows the live update and uses the saved view to explain the total.
                  </dd>
                </div>
              </dl>
            </section>
            <section className="fl-sec">
              <h2 id="fl-faq">Demo sandbox setup FAQ</h2>
              <p>
                Before reusing a sandbox, restore the baseline and confirm that the previous
                customer&apos;s records are gone.
              </p>
              <div className={`fl-faq ${styles.questions}`}>
                {faq.map(({ q, a }) => (
                  <details key={q}>
                    <summary>{q}</summary>
                    <p>{a}</p>
                  </details>
                ))}
              </div>
            </section>
            <section className="fl-sec">
              <h2>Plan the walkthrough</h2>
              <p>
                Match each talking point to a screen you can show live. Use the{' '}
                <a href="https://noumi.ai/blog/how-to-create-a-demo-script-with-ai">
                  demo script guide
                </a>{' '}
                to write your talking points. Plan the sequence with the{' '}
                <Link href="/resources/technical-demo-storyboard">technical demo storyboard</Link>,
                or browse <Link href={category}>demo and prototype resources</Link>.
              </p>
            </section>
            <div className="fl-actions">
              <Download placement="file" />
            </div>
          </article>
        </div>
      </main>
    </DownloadFeedback>
  )
}
