// @vitest-environment node
import { readFile, readdir } from 'node:fs/promises'
import { join } from 'node:path'
import type { MigrateUpArgs } from '@payloadcms/db-d1-sqlite'
import { renderToReadableStream } from 'react-dom/server'
import sharp from 'sharp'
import { describe, expect, it, vi } from 'vitest'
import { GET, POST } from '@/app/api/site/use-case-views/route'
import { LibraryPage, libraryMetadata } from '@/components/site/usecase-library/LibraryPage'
import { LibraryConnection } from '@/components/site/LibraryConnection'
import { cardOutputs } from '@/components/site/usecase-library/card-outputs'
import { getCategoryExamples, useCaseLibraryIndex } from '@/lib/site/usecase-library-cms'
import { bySlug } from '@/lib/site/free-library'
import {
  USECASE_CATALOG,
  USECASE_EXAMPLES,
  exampleBySlug,
  libraryCover,
  libraryShare,
} from '@/lib/site/usecase-library-examples'
import { reviewExamples } from '@/lib/site/usecase-library-review-examples'
import { libraryPath, USECASE_MENU_LINKS } from '@/lib/site/usecase-library-routes'
import { up as initialize } from '@/migrations/20261210_150000_use_case_library'
import { up as expand } from '@/migrations/20261210_200000_expand_case_library'
import { up as addReviews } from '@/migrations/20261231_010000_add_review_case_examples'
import type { UseCaseLibraryEntry as Entry } from '@/payload-types'
import { orderLocalMigrations } from '../../tooling/infra/order-local-migrations'

const { snapshot, reads, writes } = vi.hoisted(() => ({
  snapshot: vi.fn(),
  reads: vi.fn(),
  writes: vi.fn(),
}))
vi.mock('next/headers', () => ({ draftMode: async () => ({ isEnabled: false }) }))
vi.mock('next/navigation', () => ({ useSearchParams: () => new URLSearchParams() }))
vi.mock('@/lib/site/official-snapshot-store', () => ({
  readOfficialSnapshot: snapshot,
  createOfficialSnapshotKey: (key: string) => key,
}))
vi.mock('@/lib/site/payload-client', () => ({ getSitePayloadClient: vi.fn() }))
vi.mock('@opennextjs/cloudflare', () => ({
  getCloudflareContext: async () => ({
    env: { APP_ENV: 'production', D1: { prepare: () => ({ all: reads, bind: writes }) } },
  }),
}))

async function library() {
  const current = new Map<string, Entry>()
  const drafts = new Map<string, Entry>()
  const req = {}
  const args = {
    req,
    db: { run: async () => {}, all: async () => [] as { name: string }[] },
    payload: {
      findGlobal: async () => ({}),
      find: async ({ where, draft }: { where: { slug: { equals: string } }; draft?: boolean }) => {
        const slug = where.slug.equals
        const row = (draft && drafts.get(slug)) || current.get(slug)
        return { docs: row ? [row] : [] }
      },
      create: async ({ data, req: request }: { data: Entry; req: unknown }) => {
        expect(request).toBe(req)
        expect(current.has(data.slug)).toBe(false)
        current.set(data.slug, { ...data, id: current.size + 1, updatedAt: '2026-12-31T00:00:00Z' })
      },
      update: async ({ id, data }: { id: number; data: Partial<Entry> }) => {
        const row = [...current.values()].find((entry) => entry.id === id)
        if (!row) throw new Error('Unknown entry ' + id)
        Object.assign(row, data)
      },
    },
  } as unknown as MigrateUpArgs
  await initialize(args)
  await expand(args)
  return { args, current, drafts }
}

async function html(node: React.ReactNode) {
  const stream = await renderToReadableStream(node)
  await stream.allReady
  return new Response(stream).text()
}

describe('Consulting and security review examples', () => {
  it('loads document lock relations before the first local case update and retains the original ledger names', async () => {
    const files = (await readdir('src/migrations'))
      .filter((name) => name.endsWith('.ts') && name !== 'index.ts')
      .sort()
      .map((name) => ({ name: name.slice(0, -3) }))
    const ordered = orderLocalMigrations(files)
    const names = ordered.map(({ name }) => name)
    const expand = names.indexOf('20261210_200000_expand_case_library')
    expect(expand).toBeGreaterThan(0)
    expect(names[expand - 1]).toBe('20261223_120000_whats_new')
    expect(names.indexOf('20261210_160000_banners')).toBeLessThan(expand)
    expect([...names].sort()).toEqual(files.map(({ name }) => name))
    expect(orderLocalMigrations(ordered)).toEqual(ordered)
    const previous = new Set(
      files
        .map(({ name }) => name)
        .filter((name) => name <= '20261230_140000_project_workspace_copy'),
    )
    expect(names.filter((name) => !previous.has(name))).toContain(
      '20261231_010000_add_review_case_examples',
    )
  })

  it('adds the two CMS entries after the launch set without changing the eight menu links', async () => {
    const { args, current } = await library()
    expect(USECASE_EXAMPLES).toHaveLength(28)
    expect(USECASE_CATALOG).toHaveLength(30)
    expect(new Set(USECASE_CATALOG.map(({ id }) => id)).size).toBe(30)
    const before = structuredClone([...current.values()])
    await addReviews(args)
    expect([...current.values()].slice(0, before.length)).toEqual(before)
    const entries = [...current.values()]
    const cards = getCategoryExamples(entries, 'all')
    expect(cards).toHaveLength(30)
    expect(cards.slice(-2).map((row) => row.slug)).toEqual(reviewExamples.map((item) => item.slug))
    expect(USECASE_MENU_LINKS).toHaveLength(8)
    const paths = useCaseLibraryIndex(entries).map(({ path }) => path)
    for (const example of USECASE_CATALOG) {
      expect(paths).toContain(libraryPath(example.slug))
      expect(exampleBySlug(example.publicSlug)).toBe(example)
      expect(cardOutputs(example).length).toBeGreaterThan(0)
      expect(getCategoryExamples(entries, example.category).map((row) => row.slug)).toContain(
        example.slug,
      )
    }
  })

  it('preserves existing copy, unpublished work and custom positions, including on a retry', async () => {
    const { args, current, drafts } = await library()
    const old = current.get('solution-proposal')!
    old.displayOrder = 351
    old.body = 'A revised scope'
    const [proposal, security] = reviewExamples
    drafts.set(proposal.slug, { ...old, slug: 'consulting-proposal-example', _status: 'draft' })
    await addReviews(args)
    expect(current.has(proposal.slug)).toBe(false)
    expect(current.get(security.slug)?._status).toBe('published')
    current.get(security.slug)!.displayOrder = 74
    current.get(security.slug)!.heading = 'Editor version'
    const publishedCopy = structuredClone([...current])
    const draftCopy = structuredClone([...drafts])
    await addReviews(args)
    expect([...current]).toEqual(publishedCopy)
    expect([...drafts]).toEqual(draftCopy)
    expect(current.get('solution-proposal')).toMatchObject({
      displayOrder: 351,
      body: 'A revised scope',
    })
  })

  it.each(reviewExamples)(
    'renders the $slug guide, metadata, previews and breadcrumbs on the server',
    async (example) => {
      const { current, args } = await library()
      await addReviews(args)
      snapshot.mockResolvedValue([...current.values()])
      const entry = current.get(example.slug)!
      const route = libraryPath(example.slug)
      const origin = process.env.NEXT_PUBLIC_SITE_URL || 'https://noumi.ai'
      const metadata = await libraryMetadata(example.slug)
      expect(metadata.title).toBe(entry.title)
      expect(entry.title.length).toBeGreaterThanOrEqual(40)
      expect(entry.title.length).toBeLessThanOrEqual(60)
      expect(entry.description.length).toBeGreaterThanOrEqual(120)
      expect(entry.description.length).toBeLessThanOrEqual(160)
      expect(metadata.alternates?.canonical).toBe(origin + route)
      expect(metadata.openGraph?.images).toContainEqual(
        expect.objectContaining({
          url: origin + libraryShare(example.slug),
        }),
      )
      const page = await html(await LibraryPage({ slug: example.slug }))
      expect(page.match(/<h1[ >]/g)).toHaveLength(1)
      expect(page).toContain('data-case-slug="' + example.slug + '"')
      expect(page).toContain('data-category="' + example.category + '"')
      expect(page).toContain('data-replay-action="replay"')
      expect(page).toMatch(
        /<button [^>]*disabled=""[^>]*aria-busy="true"[^>]*data-replay-action="replay"/,
      )
      expect(page).not.toContain('data-workspace-first-answer')
      expect(page).not.toContain('data-workspace-follow-up')
      expect(page).toContain('class="case-table"')
      expect(page).toContain('scope="row"')
      expect(page).toContain(
        '<td><span>' + (example.category === 'rp' ? 'First draft' : 'Initial quote') + '</span>',
      )
      expect(page).toContain('role="region"')
      expect(example.evidence?.pages.map((page) => page.src.split('/').at(-1))).toEqual(
        example.category === 'rp'
          ? ['survey.webp', 'survey-evidence.webp', 'review.webp', 'reviewed.webp']
          : ['willow.webp', 'budget.webp'],
      )
      for (const proof of example.evidence!.pages) expect(page).toContain('src="' + proof.src + '"')
      expect(page).toContain('aria-label="Try this workflow"')
      expect(page).not.toContain('detailTitleContinuation')
      expect(page).toContain('aria-label="Related use cases"')
      expect(page).toContain('usecase_try_in_noumi_hero')
      expect(page).not.toMatch(
        /\sdownload[ =/>]|projectId=|topicId=|\/Users\/|QA_Trial|Opening document|C-01(49|50)/,
      )
      const schema = JSON.parse(
        page.match(/<script type="application\/ld\+json">(.+?)<\/script>/)![1],
      )
      expect(schema['@graph']).toContainEqual(
        expect.objectContaining({
          '@type': 'WebPage',
          name: entry.heading,
          url: origin + route,
        }),
      )
      expect(schema['@graph']).toContainEqual(
        expect.objectContaining({ '@type': 'BreadcrumbList' }),
      )
      const categoryPage = await html(await LibraryPage({ slug: example.category }))
      expect(categoryPage).toContain('href="' + route + '"')
      expect(categoryPage).toContain('data-case-cover="' + example.slug + '"')
      for (const [src, width, height] of [
        [libraryCover(example.slug), 880, 545],
        [libraryCover(example.slug).replace('.webp', '-360.webp'), 360, 223],
        [libraryCover(example.slug).replace('.webp', '-640.webp'), 640, 396],
        [libraryShare(example.slug), 1200, 630],
        ...example.evidence!.pages.map((p) => [p.src, p.width, p.height] as const),
        ...example.files.flatMap((file) =>
          file.previews.map((p) => [p.src, p.width, p.height] as const),
        ),
      ] as const) {
        const metadata = await sharp(await readFile(join('public', src))).metadata()
        expect([metadata.width, metadata.height], src).toEqual([width, height])
        expect(metadata.exif).toBeUndefined()
        expect(metadata.xmp).toBeUndefined()
      }
      for (const file of example.files) {
        expect(file.kind).toBe('preview')
        expect(file.previews.length).toBeGreaterThan(0)
        expect(page).toContain('href="' + file.url + '"')
      }
      for (const match of page.matchAll(/href="\/resources\/([^"?#]+)"/g)) {
        expect(bySlug(match[1]), match[1]).toBeDefined()
      }
      if (example.category === 'rp') {
        for (const text of [
          'S1',
          'S2',
          'S3',
          'A1',
          'A2',
          'A3',
          'A4',
          'A5',
          'QA Summary',
          'Security!C2:E4',
          '24 hours',
        ])
          expect(page).toContain(text)
        expect(page).toContain('href="/resources/security-questionnaire-template"')
      } else {
        for (const text of [
          '12 hours',
          'CSV',
          '$9,600',
          '$7,200',
          '$2,400',
          '$8,000',
          '$800',
          'sign off',
        ])
          expect(page).toContain(text)
        expect(page.includes('href="/resources/consulting-proposal-template"')).toBe(
          Boolean(bySlug('consulting-proposal-template')),
        )
      }
    },
  )

  it.each(['security-questionnaire-template', 'security-questionnaire-evidence-check-skill'])(
    'links from %s only after its workflow is published',
    async (resource) => {
      snapshot.mockResolvedValue([])
      expect(await LibraryConnection({ resource })).toBeNull()
      snapshot.mockResolvedValue([
        { slug: 'security-questionnaire-response', _status: 'published' },
      ])
      const link = await html(await LibraryConnection({ resource }))
      expect(link).toContain('href="/use-cases-library/security-questionnaire-response"')
    },
  )

  it('starts both cards at zero and counts actual visits under the correct keys', async () => {
    const counts = async () =>
      ((await (await GET()).json()) as { counts: Record<string, number> }).counts
    const saved: { slug: string; views: number }[] = []
    reads.mockImplementation(async () => ({ results: saved }))
    writes.mockImplementation((slug: string) => ({
      first: async () => {
        saved.push({ slug, views: 1 })
        return { views: 1 }
      },
    }))
    for (const { slug, initialViews } of reviewExamples) {
      expect(initialViews).toBe(0)
      expect((await counts())[slug] ?? initialViews).toBe(0)
      const request = new Request('https://noumi.ai/api/site/use-case-views', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ slug }),
      })
      expect((await POST(request)).status).toBe(200)
      expect((await counts())[slug]).toBe(1)
    }
  })
})
