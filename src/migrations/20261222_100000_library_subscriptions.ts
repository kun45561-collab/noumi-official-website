import { sql, type MigrateUpArgs, type MigrateDownArgs } from '@payloadcms/db-d1-sqlite'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.run(sql`CREATE TABLE IF NOT EXISTS library_subscriptions (
    id integer PRIMARY KEY NOT NULL,
    email text NOT NULL COLLATE NOCASE UNIQUE,
    resource text NOT NULL,
    placement text NOT NULL,
    consent text NOT NULL,
    status text NOT NULL DEFAULT 'subscribed',
    updated_at text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')) NOT NULL,
    created_at text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')) NOT NULL
  )`)
  await db.run(
    sql`CREATE INDEX IF NOT EXISTS library_subscriptions_created_at_idx ON library_subscriptions(created_at)`,
  )
}
export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.run(sql`DROP TABLE IF EXISTS library_subscriptions`)
}
