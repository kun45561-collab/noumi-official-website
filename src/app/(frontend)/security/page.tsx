import { NextSteps } from '@/components/site/NextSteps'
import { SecurityContents } from './SecurityContents'
import { SecurityScene } from './SecurityScene'
import { StructuredData } from '@/components/site/StructuredData'
import { SITE_ENTITIES } from '@/lib/site/json-ld'
import { createManagedMetadata, getManagedJsonLd } from '@/lib/site/managed-settings'
import { OFFICIAL_SITE_URL } from '@/lib/site/official-site'
import content from './content.json'
import styles from './security.module.css'

const securityMeta = {
  title: 'Data Security, Encryption and Compliance | Noumi',
  description:
    'Learn how Noumi protects project files with workspace isolation and encryption. Review data residency options and request SOC 2 Type II documentation.',
  pathname: '/security',
}

export function generateMetadata() {
  return createManagedMetadata(securityMeta)
}

const documentation: (typeof content.groups)[number] = {
  id: 'security-documentation',
  title: 'SOC 2 Type II',
  items: [],
}
const sections = [...content.groups, documentation]
const pageUrl = new URL(securityMeta.pathname, OFFICIAL_SITE_URL).href
const [website, organization] = SITE_ENTITIES
const securityJsonLd = {
  '@context': 'https://schema.org',
  '@graph': [
    ...SITE_ENTITIES,
    {
      '@type': 'WebPage',
      '@id': `${pageUrl}#webpage`,
      url: pageUrl,
      name: securityMeta.title,
      headline: content.title,
      description: securityMeta.description,
      inLanguage: 'en',
      isPartOf: { '@id': website['@id'] },
      about: { '@id': organization['@id'] },
      publisher: { '@id': organization['@id'] },
      breadcrumb: { '@id': `${pageUrl}#breadcrumb` },
      hasPart: sections.map(({ id, title }) => ({
        '@type': 'WebPageElement',
        '@id': `${pageUrl}#${id}`,
        name: title,
        url: `${pageUrl}#${id}`,
      })),
    },
    {
      '@type': 'BreadcrumbList',
      '@id': `${pageUrl}#breadcrumb`,
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: website.url },
        { '@type': 'ListItem', position: 2, name: 'Security', item: pageUrl },
      ],
    },
  ],
}

const shortcuts = [
  {
    id: 'datacenters',
    title: 'Data residency',
    detail: 'Three Google Cloud regions',
    path: 'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0ZM2 12h20M12 2C6.5 7 6.5 17 12 22c5.5-5 5.5-15 0-20Z',
  },
  {
    id: 'isolation',
    title: 'Data isolation',
    detail: 'Workspace access controls',
    path: 'M12 2 1.5 7.5 12 13l10.5-5.5L12 2ZM2 12l10 5.5L22 12M2 16.5 12 22l10-5.5',
  },
  {
    id: 'usage',
    title: 'Data usage',
    detail: 'AI model training policy',
    path: 'M5 2.5h10l4.5 4.6v14.4H5z M14.5 2.5v5h5 M8.5 12h7m-7 4h5',
  },
  {
    id: 'encryption',
    title: 'Encryption',
    detail: 'AES-256 and TLS\u00a01.2+',
    path: 'M5 10h14a1.5 1.5 0 0 1 1.5 1.5v8A1.5 1.5 0 0 1 19 21H5a1.5 1.5 0 0 1-1.5-1.5v-8A1.5 1.5 0 0 1 5 10ZM7 10V7a5 5 0 0 1 10 0v3m-5 4v3',
  },
]

function Arrow() {
  return (
    <svg
      aria-hidden="true"
      width="18"
      height="18"
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M4 4l12 12M6 16h10V6" />
    </svg>
  )
}

function ReferenceTable({ id }: { id: string }) {
  const table = content.references[id as keyof typeof content.references]
  if (!table) return null
  return (
    <table className={styles.reference} aria-labelledby={id}>
      <thead>
        <tr>
          {table.columns.map((label) => (
            <th key={label} scope="col">
              {label}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {table.rows.map(([label, value]) => (
          <tr key={label}>
            <th scope="row">{label}</th>
            <td>{value}</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

export default async function SecurityPage() {
  return (
    <div className="page-body">
      <StructuredData data={await getManagedJsonLd(securityMeta.pathname, securityJsonLd)} />
      <main className={styles.page}>
        <section className={styles.hero} aria-labelledby="security-title">
          <div className={styles.opening}>
            <div className={styles.copy}>
              <p className={styles.kicker}>{content.eyebrow}</p>
              <h1 id="security-title">{content.title}</h1>
              <p className={styles.intro}>{content.intro}</p>
              <a
                className={styles.request}
                href={`#${documentation.id}`}
                data-analytics-event="official_cta_clicked"
                data-analytics-cta-id="security_documentation_jump"
                data-analytics-placement="security_hero"
                data-analytics-action="navigate"
              >
                Request security documents <Arrow />
              </a>
            </div>
            <SecurityScene />
          </div>
        </section>

        <nav className={styles.quick} aria-label="Security highlights">
          {shortcuts.map(({ id, title, detail, path }) => (
            <a
              href={'#' + id}
              key={id}
              data-analytics-event="official_cta_clicked"
              data-analytics-cta-id={'security_jump_' + id}
              data-analytics-placement="security_highlights"
              data-analytics-action="navigate"
            >
              <svg
                width="25"
                height="25"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.45"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d={path} />
              </svg>
              <span>
                <strong>
                  {title}
                  <Arrow />
                </strong>
                <span>{detail}</span>
              </span>
            </a>
          ))}
        </nav>

        <div className={styles.layout}>
          <SecurityContents groups={sections} />
          <div className={styles.sections}>
            {content.groups.map((group, i) => (
              <section className={styles.chapter} key={group.id} aria-labelledby={group.id}>
                <h2 id={group.id}>
                  <span aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>
                  {group.title}
                </h2>
                {group.items.map((item) => (
                  <div className={styles.topic} key={item.id}>
                    <h3 id={item.id}>{item.title}</h3>
                    {item.paragraphs.map((paragraph, index) => (
                      <div key={paragraph}>
                        <p>{paragraph}</p>
                        {index === 0 && <ReferenceTable id={item.id} />}
                      </div>
                    ))}
                  </div>
                ))}
              </section>
            ))}
            <aside
              className={styles.contact}
              id={documentation.id}
              aria-label="Request security documentation"
            >
              <h2>{documentation.title}</h2>
              <p>{content.audit}</p>
              <p>
                {content.contactText}{' '}
                <a
                  href={`mailto:${content.email}`}
                  data-analytics-event="official_cta_clicked"
                  data-analytics-cta-id="security_documentation_email"
                  data-analytics-placement="security_documentation"
                  data-analytics-action="email"
                >
                  {content.email}
                </a>
                .
              </p>
            </aside>
          </div>
        </div>
        <NextSteps page="security" />
      </main>
    </div>
  )
}
