import { sql, type MigrateDownArgs, type MigrateUpArgs } from '@payloadcms/db-d1-sqlite'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.run(sql`
    CREATE TABLE IF NOT EXISTS use_case_view_counts (
      slug TEXT PRIMARY KEY NOT NULL,
      views INTEGER NOT NULL CHECK (views >= 0)
    ) WITHOUT ROWID
  `)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.run(sql`DROP TABLE IF EXISTS use_case_view_counts`)
}
