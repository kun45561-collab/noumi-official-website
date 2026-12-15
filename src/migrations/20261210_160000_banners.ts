import { sql, type MigrateUpArgs, type MigrateDownArgs } from '@payloadcms/db-d1-sqlite'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.run(sql`CREATE TABLE IF NOT EXISTS banners (
    id integer PRIMARY KEY NOT NULL, title text, message text, mobile_message text,
    cta text, href text, color text DEFAULT '#242033', dismissible integer DEFAULT 1,
    enabled integer DEFAULT 0, scope text DEFAULT 'all', paths text, priority numeric DEFAULT 10,
    starts_at text, ends_at text,
    updated_at text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')) NOT NULL,
    created_at text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')) NOT NULL,
    _status text DEFAULT 'draft'
  )`)
  await db.run(sql`CREATE TABLE IF NOT EXISTS _banners_v (
    id integer PRIMARY KEY NOT NULL, parent_id integer REFERENCES banners(id) ON DELETE set null,
    version_title text, version_message text, version_mobile_message text, version_cta text, version_href text,
    version_color text DEFAULT '#242033', version_dismissible integer DEFAULT 1, version_enabled integer DEFAULT 0,
    version_scope text DEFAULT 'all', version_paths text, version_priority numeric DEFAULT 10,
    version_starts_at text, version_ends_at text, version_updated_at text, version_created_at text,
    version__status text DEFAULT 'draft',
    created_at text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')) NOT NULL,
    updated_at text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')) NOT NULL,
    snapshot integer, published_locale text, latest integer, autosave integer
  )`)
  for (const column of ['created_at', 'updated_at', '_status']) {
    await db.run(sql.raw(`CREATE INDEX IF NOT EXISTS banners_${column}_idx ON banners(${column})`))
  }
  await db.run(
    sql`CREATE INDEX IF NOT EXISTS banners_schedule_idx ON banners(_status,enabled,starts_at,ends_at)`,
  )
  for (const column of [
    'parent_id',
    'version_updated_at',
    'version_created_at',
    'version__status',
    'created_at',
    'updated_at',
    'latest',
    'snapshot',
    'published_locale',
  ]) {
    await db.run(
      sql.raw(`CREATE INDEX IF NOT EXISTS _banners_v_${column}_idx ON _banners_v(${column})`),
    )
  }
  const columns = await db.all<{ name: string }>(
    sql`PRAGMA table_info(payload_locked_documents_rels)`,
  )
  if (!columns.some((c) => c.name === 'banners_id'))
    await db.run(
      sql`ALTER TABLE payload_locked_documents_rels ADD banners_id integer REFERENCES banners(id) ON DELETE cascade`,
    )
  await db.run(
    sql`CREATE INDEX IF NOT EXISTS payload_locked_documents_rels_banners_id_idx ON payload_locked_documents_rels(banners_id)`,
  )
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.run(sql`DROP INDEX IF EXISTS payload_locked_documents_rels_banners_id_idx`)
  await db.run(sql`ALTER TABLE payload_locked_documents_rels DROP COLUMN banners_id`)
  await db.run(sql`DROP TABLE IF EXISTS _banners_v`)
  await db.run(sql`DROP TABLE IF EXISTS banners`)
}
