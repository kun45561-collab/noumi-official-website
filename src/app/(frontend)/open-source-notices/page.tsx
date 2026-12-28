import Link from 'next/link'
import { createOfficialMetadata } from '@/lib/site/official-site'
import { noticesSchema, pathFor, resources, root, scenarios } from '@/lib/site/free-library'
import '@/components/site/library-chrome.css'
import '@/components/site/free-library/free-library.css'
import styles from './notices.module.css'

export const metadata = createOfficialMetadata({
  title: 'Open Source Notices for the Free Library — Noumi',
  description:
    'Find the authors and terms for original files, adaptations and reference materials used in Noumi’s Free Library. Browse sources by project stage.',
  pathname: '/open-source-notices',
})

export default function OpenSourceNotices() {
  const credited = scenarios
    .flatMap((stage) => resources.filter((r) => r.stage === stage.slug))
    .flatMap((resource) => (resource.source ? [{ ...resource, source: resource.source }] : []))
  return (
    <main className={'fl-page ' + styles.page}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(noticesSchema(credited)).replace(/</g, '\\u003c'),
        }}
      />
      <div className="fl-shell">
        <header className={styles.intro}>
          <nav className="fl-crumb" aria-label="Breadcrumb">
            <Link href={root}>Free Library</Link>
            <span className="fl-crumb-sep" aria-hidden="true">
              /
            </span>
            <span aria-current="page">Notices</span>
          </nav>
          <h1>Open source notices</h1>
          <p>
            Check the sources for {credited.length} resources. Each entry links to the download
            page, which explains whether the material was shared as published, adapted or used as a
            reference.
          </p>
        </header>
        <div className={styles.layout}>
          <nav aria-label="Find notices by stage" className={styles.index}>
            {scenarios.map((stage) => (
              <a key={stage.slug} href={'#' + stage.slug}>
                {stage.label}
              </a>
            ))}
          </nav>
          <div className={styles.groups}>
            {scenarios.map((stage) => (
              <section key={stage.slug} id={stage.slug}>
                <h2>{stage.label}</h2>
                <table>
                  <thead>
                    <tr>
                      <th scope="col">Resource</th>
                      <th scope="col">Publisher</th>
                      <th scope="col">Terms and use</th>
                    </tr>
                  </thead>
                  <tbody>
                    {credited
                      .filter((r) => r.stage === stage.slug)
                      .map((r) => (
                        <tr key={r.slug}>
                          <th scope="row">
                            <Link href={pathFor(r.slug)}>{r.title}</Link>
                          </th>
                          <td>{r.source.by}</td>
                          <td>{r.source.license}</td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </section>
            ))}
          </div>
        </div>
      </div>
    </main>
  )
}
