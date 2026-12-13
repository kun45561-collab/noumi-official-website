import { type MigrateUpArgs, sql } from '@payloadcms/db-d1-sqlite'
import { withUseCaseLibraryMenu } from '../lib/site/usecase-library-menu'
import { USECASE_EXAMPLES } from '../lib/site/usecase-library-examples'
import seed from '../lib/site/usecase-library-seed.json'
import type { UseCaseLibraryEntry } from '../payload-types'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.run(sql`CREATE TABLE IF NOT EXISTS use_case_library_entries (
    id integer PRIMARY KEY NOT NULL,
    slug text, heading text, intro text, card_title text, summary text, cover_alt text,
    body text, title text, description text, share_title text, share_description text,
    primary_category text, secondary_category text, display_order numeric, editorial_tags text,
    updated_at text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
    created_at text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
    _status text DEFAULT 'draft'
  )`)
  await db.run(sql`CREATE TABLE IF NOT EXISTS _use_case_library_entries_v (
    id integer PRIMARY KEY NOT NULL,
    parent_id integer REFERENCES use_case_library_entries(id) ON DELETE set null,
    version_slug text, version_heading text, version_intro text, version_card_title text,
    version_summary text, version_cover_alt text, version_body text, version_title text,
    version_description text, version_share_title text, version_share_description text,
    version_primary_category text, version_secondary_category text, version_display_order numeric, version_editorial_tags text,
    version_updated_at text, version_created_at text, version__status text DEFAULT 'draft',
    created_at text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
    updated_at text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
    snapshot integer, published_locale text, latest integer, autosave integer
  )`)
  await db.run(
    sql`CREATE UNIQUE INDEX IF NOT EXISTS use_case_library_entries_slug_idx ON use_case_library_entries(slug)`,
  )
  for (const column of ['updated_at', 'created_at', '_status']) {
    await db.run(
      sql.raw(
        `CREATE INDEX IF NOT EXISTS use_case_library_entries_${column}_idx ON use_case_library_entries(${column})`,
      ),
    )
  }
  for (const column of [
    'parent_id',
    'updated_at',
    'created_at',
    'latest',
    'snapshot',
    'published_locale',
    'version_slug',
    'version__status',
  ]) {
    await db.run(
      sql.raw(
        `CREATE INDEX IF NOT EXISTS _use_case_library_entries_v_${column}_idx ON _use_case_library_entries_v(${column})`,
      ),
    )
  }
  const lockedColumns = await db.all<{ name: string }>(
    sql`PRAGMA table_info(payload_locked_documents_rels)`,
  )
  if (!lockedColumns.some(({ name }) => name === 'use_case_library_entries_id')) {
    await db.run(
      sql`ALTER TABLE payload_locked_documents_rels ADD use_case_library_entries_id integer REFERENCES use_case_library_entries(id) ON DELETE cascade`,
    )
  }
  await db.run(
    sql`CREATE INDEX IF NOT EXISTS payload_locked_documents_rels_use_case_library_entries_id_idx ON payload_locked_documents_rels(use_case_library_entries_id)`,
  )

  // The expansion migration recognizes these seven original defaults to preserve editor changes.
  // The live catalog can be reordered independently of this seed.
  const originalCases = seed.filter((entry) => entry.cardTitle)
  for (const entry of seed) {
    const { docs } = await payload.find({
      collection: 'use-case-library-entries',
      where: { slug: { equals: entry.slug } },
      limit: 1,
      depth: 0,
      draft: true,
      req,
    })
    if (docs.length) continue
    const position = originalCases.indexOf(entry)
    const example = USECASE_EXAMPLES.find(({ slug }) => slug === entry.slug)
    await payload.create({
      collection: 'use-case-library-entries',
      data: {
        ...entry,
        slug: entry.slug as UseCaseLibraryEntry['slug'],
        ...(position >= 0 &&
          example && {
            primaryCategory: example.category as UseCaseLibraryEntry['primaryCategory'],
            secondaryCategory: example.alsoIn?.[0] as UseCaseLibraryEntry['secondaryCategory'],
            displayOrder: (position + 1) * 10,
          }),
        _status: 'published',
      },
      draft: false,
      context: { skipOfficialSnapshot: true },
      req,
    })
  }

  const published = await payload.findGlobal({ slug: 'menu-settings', draft: false, depth: 0, req })
  const draft = await payload.findGlobal({ slug: 'menu-settings', draft: true, depth: 0, req })
  if (published._status === 'published') {
    await payload.updateGlobal({
      slug: 'menu-settings',
      data: { ...withUseCaseLibraryMenu(published), _status: 'published' },
      context: { skipOfficialSnapshot: true },
      req,
    })
  }
  if (draft._status === 'draft') {
    await payload.updateGlobal({
      slug: 'menu-settings',
      data: { ...withUseCaseLibraryMenu(draft), _status: 'draft' },
      draft: true,
      context: { skipOfficialSnapshot: true },
      req,
    })
  }
}

// Published editorial changes and drafts survive a code rollback.
export async function down(): Promise<void> {}
