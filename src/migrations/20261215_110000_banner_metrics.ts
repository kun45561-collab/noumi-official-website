import { sql, type MigrateUpArgs, type MigrateDownArgs } from '@payloadcms/db-d1-sqlite'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.run(sql`CREATE TABLE IF NOT EXISTS banner_metrics (
   banner_id integer PRIMARY KEY REFERENCES banners(id) ON DELETE CASCADE,
   views integer NOT NULL DEFAULT 0,
   clicks integer NOT NULL DEFAULT 0
 )`)
}
export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.run(sql`DROP TABLE IF EXISTS banner_metrics`)
}
