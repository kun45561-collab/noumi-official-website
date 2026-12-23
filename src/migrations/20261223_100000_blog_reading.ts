import { sql, type MigrateDownArgs, type MigrateUpArgs } from '@payloadcms/db-d1-sqlite'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  // Ke already has the prototype columns. Preserve both drafts and published values on upgrade.
  const current = await db.all<{ name: string }>(sql`PRAGMA table_info(blog_posts_locales)`)
  if (!current.some(({ name }) => name === 'reading_layout')) {
    await db.run(sql`ALTER TABLE blog_posts_locales ADD reading_layout text`)
  }
  const versions = await db.all<{ name: string }>(sql`PRAGMA table_info(_blog_posts_v_locales)`)
  if (!versions.some(({ name }) => name === 'version_reading_layout')) {
    await db.run(sql`ALTER TABLE _blog_posts_v_locales ADD version_reading_layout text`)
  }
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.run(sql`ALTER TABLE _blog_posts_v_locales DROP COLUMN version_reading_layout`)
  await db.run(sql`ALTER TABLE blog_posts_locales DROP COLUMN reading_layout`)
}
