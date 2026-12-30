import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'

import libraryStyles from '@/components/site/usecase-library/library.module.css'
import { createOfficialMetadata } from '@/lib/site/official-site'
import { getCaseDeliverables } from '@/lib/site/usecase-deliverables'

import styles from './deliverables.module.css'

type Props = { params: Promise<{ slug: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const example = getCaseDeliverables(slug)
  if (!example) notFound()
  return createOfficialMetadata({
    title: `${example.title} | Noumi`,
    description: example.description,
    pathname: `/use-cases-library/files/${slug}`,
  })
}

export default async function CaseDeliverablesPage({ params }: Props) {
  const { slug } = await params
  const example = getCaseDeliverables(slug)
  if (!example) notFound()

  const primaryFile = example.files[0]

  return (
    <main className={libraryStyles.page}>
      <div className={styles.shell}>
        <header className={styles.header}>
          <Link className={styles.back} href={`/use-cases-library/${example.caseSlug}`}>
            {example.caseTitle}
          </Link>
          <h1>{example.title}</h1>
          <p>{example.description}</p>
        </header>
        <div className={styles.content}>
          {primaryFile.read && (
            <a
              className={styles.cover}
              href={primaryFile.read}
              aria-label={`Read ${primaryFile.title} (PDF)`}
            >
              {/* Existing case preview at its original proportions. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img {...example.cover} alt={example.cover.alt} />
            </a>
          )}
          <ul className={styles.files} aria-label="Case files">
            {example.files.map(({ title, read, download }) => (
              <li key={title}>
                <h2>{title}</h2>
                <div className={styles.actions}>
                  {read && (
                    <a
                      href={read}
                      aria-label={`${read.endsWith('.pdf') ? 'Read' : 'View'} ${title}`}
                    >
                      {read.endsWith('.pdf') ? 'Read PDF' : 'View preview'}
                    </a>
                  )}
                  {download && (
                    <a href={download} download aria-label={`Download ${title}`}>
                      {download.endsWith('.docx') ? 'Download Word' : 'Download file'}
                    </a>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </main>
  )
}
