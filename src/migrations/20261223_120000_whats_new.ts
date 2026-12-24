import { sql, type MigrateDownArgs, type MigrateUpArgs } from '@payloadcms/db-d1-sqlite'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.run(sql`CREATE TABLE whats_new (
	id integer PRIMARY KEY NOT NULL,
	title text,
	slug text,
	release_date text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
	update_type text DEFAULT 'New',
	summary text,
	lead text,
	preview_kind text DEFAULT 'media',
	cover_id integer,
	cover_alt text,
	card_title text,
	card_text text,
	benefit_one text,
	benefit_two text,
	benefit_three text,
	button_text text DEFAULT 'Try Noumi Free',
	button_url text,
	cta text DEFAULT 'Try it in Noumi',
	list_url text,
	meta_title text,
	meta_description text,
	og_title text,
	og_description text,
	og_image_id integer,
	updated_at text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
	created_at text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
	_status text DEFAULT 'draft',
	FOREIGN KEY (cover_id) REFERENCES media(id) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (og_image_id) REFERENCES media(id) ON UPDATE no action ON DELETE set null
)`)
  await db.run(sql`CREATE TABLE whats_new_sections (
	_order integer NOT NULL,
	_parent_id integer NOT NULL,
	id text PRIMARY KEY NOT NULL,
	kind text DEFAULT 'section',
	heading text,
	body text,
	asset_id integer,
	demo text,
	href text,
	toc text,
	anchor text,
	FOREIGN KEY (asset_id) REFERENCES media(id) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (_parent_id) REFERENCES whats_new(id) ON UPDATE no action ON DELETE cascade
)`)
  await db.run(sql`CREATE TABLE _whats_new_v (
	id integer PRIMARY KEY NOT NULL,
	parent_id integer,
	version_title text,
	version_slug text,
	version_release_date text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
	version_update_type text DEFAULT 'New',
	version_summary text,
	version_lead text,
	version_preview_kind text DEFAULT 'media',
	version_cover_id integer,
	version_cover_alt text,
	version_card_title text,
	version_card_text text,
	version_benefit_one text,
	version_benefit_two text,
	version_benefit_three text,
	version_button_text text DEFAULT 'Try Noumi Free',
	version_button_url text,
	version_cta text DEFAULT 'Try it in Noumi',
	version_list_url text,
	version_meta_title text,
	version_meta_description text,
	version_og_title text,
	version_og_description text,
	version_og_image_id integer,
	version_updated_at text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
	version_created_at text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
	version__status text DEFAULT 'draft',
	created_at text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
	updated_at text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
	snapshot integer,
	published_locale text,
	latest integer,
	autosave integer,
	FOREIGN KEY (parent_id) REFERENCES whats_new(id) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (version_cover_id) REFERENCES media(id) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (version_og_image_id) REFERENCES media(id) ON UPDATE no action ON DELETE set null
)`)
  await db.run(sql`CREATE TABLE _whats_new_v_version_sections (
	_order integer NOT NULL,
	_parent_id integer NOT NULL,
	id integer PRIMARY KEY NOT NULL,
	kind text DEFAULT 'section',
	heading text,
	body text,
	asset_id integer,
	demo text,
	href text,
	toc text,
	anchor text,
	_uuid text,
	FOREIGN KEY (asset_id) REFERENCES media(id) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (_parent_id) REFERENCES _whats_new_v(id) ON UPDATE no action ON DELETE cascade
)`)
  await db.run(sql`CREATE UNIQUE INDEX whats_new_slug_idx ON whats_new (slug)`)
  await db.run(sql`CREATE INDEX whats_new_cover_idx ON whats_new (cover_id)`)
  await db.run(sql`CREATE INDEX whats_new__status_idx ON whats_new (_status)`)
  await db.run(sql`CREATE INDEX whats_new_og_image_idx ON whats_new (og_image_id)`)
  await db.run(sql`CREATE INDEX whats_new_updated_at_idx ON whats_new (updated_at)`)
  await db.run(sql`CREATE INDEX whats_new_created_at_idx ON whats_new (created_at)`)
  await db.run(sql`CREATE INDEX whats_new_sections_order_idx ON whats_new_sections (_order)`)
  await db.run(sql`CREATE INDEX whats_new_sections_asset_idx ON whats_new_sections (asset_id)`)
  await db.run(
    sql`CREATE INDEX whats_new_sections_parent_id_idx ON whats_new_sections (_parent_id)`,
  )
  await db.run(sql`CREATE INDEX _whats_new_v_parent_idx ON _whats_new_v (parent_id)`)
  await db.run(sql`CREATE INDEX _whats_new_v_latest_idx ON _whats_new_v (latest)`)
  await db.run(sql`CREATE INDEX _whats_new_v_snapshot_idx ON _whats_new_v (snapshot)`)
  await db.run(sql`CREATE INDEX _whats_new_v_autosave_idx ON _whats_new_v (autosave)`)
  await db.run(sql`CREATE INDEX _whats_new_v_created_at_idx ON _whats_new_v (created_at)`)
  await db.run(sql`CREATE INDEX _whats_new_v_updated_at_idx ON _whats_new_v (updated_at)`)
  await db.run(
    sql`CREATE INDEX _whats_new_v_published_locale_idx ON _whats_new_v (published_locale)`,
  )
  await db.run(
    sql`CREATE INDEX _whats_new_v_version_version_slug_idx ON _whats_new_v (version_slug)`,
  )
  await db.run(
    sql`CREATE INDEX _whats_new_v_version_version_cover_idx ON _whats_new_v (version_cover_id)`,
  )
  await db.run(
    sql`CREATE INDEX _whats_new_v_version_sections_order_idx ON _whats_new_v_version_sections (_order)`,
  )
  await db.run(
    sql`CREATE INDEX _whats_new_v_version_sections_asset_idx ON _whats_new_v_version_sections (asset_id)`,
  )
  await db.run(
    sql`CREATE INDEX _whats_new_v_version_version__status_idx ON _whats_new_v (version__status)`,
  )
  await db.run(
    sql`CREATE INDEX _whats_new_v_version_version_og_image_idx ON _whats_new_v (version_og_image_id)`,
  )
  await db.run(
    sql`CREATE INDEX _whats_new_v_version_version_updated_at_idx ON _whats_new_v (version_updated_at)`,
  )
  await db.run(
    sql`CREATE INDEX _whats_new_v_version_version_created_at_idx ON _whats_new_v (version_created_at)`,
  )
  await db.run(
    sql`CREATE INDEX _whats_new_v_version_sections_parent_id_idx ON _whats_new_v_version_sections (_parent_id)`,
  )
  await db.run(
    sql`ALTER TABLE payload_locked_documents_rels ADD whats_new_id integer REFERENCES whats_new(id) ON DELETE cascade`,
  )
  await db.run(
    sql`CREATE INDEX payload_locked_documents_rels_whats_new_id_idx ON payload_locked_documents_rels(whats_new_id)`,
  )
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.run(sql`DROP INDEX payload_locked_documents_rels_whats_new_id_idx`)
  await db.run(sql`ALTER TABLE payload_locked_documents_rels DROP COLUMN whats_new_id`)
  await db.run(sql`DROP TABLE _whats_new_v_version_sections`)
  await db.run(sql`DROP TABLE _whats_new_v`)
  await db.run(sql`DROP TABLE whats_new_sections`)
  await db.run(sql`DROP TABLE whats_new`)
}
