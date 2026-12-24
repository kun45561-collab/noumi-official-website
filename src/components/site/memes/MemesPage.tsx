import { withMemeAssets } from '@/lib/site/meme-assets'
import Image from 'next/image'
import type { Metadata } from 'next'
import Link from 'next/link'
import { createOfficialMetadata, OFFICIAL_SITE_URL } from '@/lib/site/official-site'
import { buildMemesSchema, MEME_RECORDS, MEMES_OG_IMAGE } from '@/lib/site/memes-catalog'
import {
  MEMES_COLLECTION_NAME,
  memeCategoryPath,
  type MemeCategory,
} from '@/lib/site/meme-categories'
import { MemesLibraryClient } from '@/components/site/memes/MemesLibraryClient'
import { IconArrow } from '@/components/site/free-library/icons'
import '@/components/site/memes/memes-library.css'

export type MemeSearchParams = { meme?: string | string[]; q?: string | string[] }

function collection(category: MemeCategory) {
  const all = category.key === 'all'
  return {
    entries: all ? MEME_RECORDS : MEME_RECORDS.filter(({ role }) => role === category.key),
    pathname: memeCategoryPath(category),
    title: `${category.seoTitle} | Noumi.ai`,
    description: all
      ? `Browse and download ${MEME_RECORDS.length} memes about client projects for presales, bid, business analysis and delivery teams.`
      : category.description,
  }
}

export function getMemesMetadata(category: MemeCategory, { meme, q }: MemeSearchParams): Metadata {
  const { entries, pathname, title, description } = collection(category)
  const selected = entries.find((item) => item.slug === meme)
  const metadata = createOfficialMetadata({
    title: selected ? `${selected.title} | ${MEMES_COLLECTION_NAME} by Noumi` : title,
    description: selected?.hook ?? description,
    pathname,
    image: MEMES_OG_IMAGE,
  })
  if (!category.index || q !== undefined) metadata.robots = { index: false, follow: true }
  if (!selected) return metadata

  // Each link previews the actual joke. The collection remains the canonical page.
  const image = {
    url: new URL(withMemeAssets(selected).downloadSrc, OFFICIAL_SITE_URL).href,
    alt: selected.alt,
    width: selected.width,
    height: selected.height,
  }
  return {
    ...metadata,
    openGraph: {
      ...metadata.openGraph,
      url: new URL(`${pathname}?meme=${selected.slug}`, OFFICIAL_SITE_URL).href,
      images: [image],
    },
    twitter: { ...metadata.twitter, card: 'summary_large_image', images: [image] },
  }
}

export function MemesPage({
  category,
  search,
}: {
  category: MemeCategory
  search: MemeSearchParams
}) {
  const { entries, pathname, title, description } = collection(category)
  const initialSlug = entries.find(({ slug }) => slug === search.meme)?.slug
  const initialQuery = typeof search.q === 'string' ? search.q.slice(0, 160) : ''
  return (
    <div className="mm-page">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(
            buildMemesSchema({ pathname, title, description, entries, heading: category.heading }),
          ).replace(/</g, '\\u003c'),
        }}
      />
      <header className={category.key === 'all' ? 'mm-masthead' : 'mm-masthead mm-category'}>
        <div className="mm-heading">
          <h1>
            <span>{category.heading}</span>
            <span className="mm-sr"> Memes</span>
            <Image
              unoptimized
              alt=""
              width={372}
              height={140}
              src="/assets/memes/memes-lettering.svg"
            />
          </h1>
          <p>
            {category.key === 'all'
              ? 'Any resemblance to your last project is entirely intentional.'
              : description}
          </p>
        </div>
        <Image
          unoptimized
          className="mm-cat"
          alt=""
          width={900}
          height={400}
          src="/assets/memes/final-project-cat.webp"
        />
      </header>
      <MemesLibraryClient
        key={category.key}
        entries={entries}
        role={category.key}
        total={MEME_RECORDS.length}
        initialSlug={initialSlug}
        initialQuery={initialQuery}
        collectionTitle={title}
        collectionDescription={description}
      />
      <aside className="mm-bridge">
        <h2>Back to work?</h2>
        <Link data-library-link="free_templates" href="/resources" prefetch={false}>
          Free templates <IconArrow size={20} />
        </Link>
        <Link data-library-link="use_cases" href="/use-cases-library" prefetch={false}>
          Use cases <IconArrow size={20} />
        </Link>
      </aside>
    </div>
  )
}
