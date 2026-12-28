import { sql, type MigrateDownArgs, type MigrateUpArgs } from '@payloadcms/db-d1-sqlite'

// The public event history is append-only. Runs and state are private bookkeeping.
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.run(sql`CREATE TABLE IF NOT EXISTS page_change_runs (
    id INTEGER PRIMARY KEY,
    release_id TEXT NOT NULL UNIQUE,
    deployment TEXT NOT NULL,
    generation TEXT,
    started_at TEXT NOT NULL,
    source TEXT NOT NULL CHECK(source IN ('deploy','cms','mcp','reconcile'))
  )`)
  await db.run(sql`CREATE TABLE IF NOT EXISTS page_change_state (
    url TEXT PRIMARY KEY NOT NULL,
    run_id INTEGER NOT NULL REFERENCES page_change_runs(id),
    baseline INTEGER NOT NULL,
    pending INTEGER NOT NULL DEFAULT 1,
    priority INTEGER NOT NULL,
    attempts INTEGER NOT NULL DEFAULT 0,
    content_hash TEXT,
    field_hashes TEXT,
    checked_at TEXT
  ) WITHOUT ROWID`)
  await db.run(sql`CREATE INDEX IF NOT EXISTS page_change_pending
    ON page_change_state(pending, priority DESC, attempts, run_id ASC)`)
  await db.run(sql`CREATE TABLE IF NOT EXISTS page_change_logs (
    id INTEGER PRIMARY KEY,
    url TEXT NOT NULL,
    module TEXT NOT NULL,
    change_type TEXT NOT NULL CHECK(change_type IN ('new','updated')),
    effective_at TEXT NOT NULL,
    source TEXT NOT NULL CHECK(source IN ('deploy','cms','mcp','reconcile')),
    changed_fields TEXT NOT NULL,
    content_hash TEXT NOT NULL,
    release_id TEXT NOT NULL REFERENCES page_change_runs(release_id),
    UNIQUE(url, release_id)
  )`)
  await db.run(
    sql`CREATE INDEX IF NOT EXISTS page_change_time ON page_change_logs(effective_at, module)`,
  )
  await db.run(
    sql`CREATE INDEX IF NOT EXISTS page_change_history ON page_change_logs(url, effective_at)`,
  )
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.run(sql`DROP TABLE IF EXISTS page_change_logs`)
  await db.run(sql`DROP TABLE IF EXISTS page_change_state`)
  await db.run(sql`DROP TABLE IF EXISTS page_change_runs`)
}
