import { sql, type MigrateDownArgs, type MigrateUpArgs } from '@payloadcms/db-d1-sqlite'
export async function up({ db }: MigrateUpArgs) {
  for (const [table, column] of [
    ['whats_new', 'schema_extras'],
    ['_whats_new_v', 'version_schema_extras'],
  ]) {
    const fields = await db.all<{ name: string }>(sql`PRAGMA table_info(${sql.raw(table)})`)
    if (!fields.some((f) => f.name === column))
      await db.run(sql`ALTER TABLE ${sql.raw(table)} ADD ${sql.raw(column)} text`)
  }
}
export async function down({ db }: MigrateDownArgs) {
  await db.run(sql`ALTER TABLE _whats_new_v DROP COLUMN version_schema_extras`)
  await db.run(sql`ALTER TABLE whats_new DROP COLUMN schema_extras`)
}
