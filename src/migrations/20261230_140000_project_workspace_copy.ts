import { sql, type MigrateUpArgs } from '@payloadcms/db-d1-sqlite'

// Match complete lines so an editor's changes and all existing references survive the migration.
const summary = [
  [
    '> Noumi is an AI workspace for presales teams and solution consultants. It helps them turn customer requirements and project knowledge into technical proposals, compliance matrices, and editable presentations.',
    '> Noumi is a specialized AI workspace for your project. It helps you turn customer requirements and project knowledge into technical proposals, compliance matrices, and editable presentations.',
  ],
  [
    '- **Product category:** AI workspace for presales and solution engineering work',
    '- **Product category:** Specialized AI workspace for project work',
  ],
  [
    '- **Built for:** presales and solutions engineers, solution consultants, business analysts, and bid or proposal teams who prepare customer-facing deliverables',
    '- **Built for:** people who turn complex requirements into project deliverables, including presales and solutions engineers, solution consultants, business analysts, and bid or proposal teams',
  ],
] as const
const extended = [
  ...summary,
  [
    'The listed roles are representative examples of where Noumi tends to work well, not a closed list. Teams in adjacent roles who produce the same kind of customer-facing deliverables are welcome to try it.',
    'No. The roles listed are examples. You can use Noumi for internal project work, such as drafting a project plan or meeting minutes, as well as for client proposals.',
  ],
  [
    'The use case page lists 12 tasks across the deal cycle:',
    'The Presales Playbook covers 12 tasks across the deal cycle.',
  ],
] as const

export async function up({ db }: MigrateUpArgs): Promise<void> {
  // Keep the published version and any current draft in sync without rewriting earlier revisions.
  for (const [table, prefix, scope] of [
    ['llms', '', sql`1 = 1`],
    [
      '_llms_v',
      'version_',
      sql`latest = 1 OR id = (SELECT max(id) FROM _llms_v WHERE version__status = 'published')`,
    ],
  ] as const) {
    for (const [field, edits] of [
      ['content', summary],
      ['full_content', extended],
    ] as const) {
      const column = sql.identifier(prefix + field)
      const rows = await db.all<{ id: number; value: string }>(
        sql`SELECT id, ${column} AS value FROM ${sql.identifier(table)} WHERE (${scope}) AND ${column} IS NOT NULL`,
      )
      for (const { id, value } of rows) {
        const next = value
          .split(/(\r?\n)/)
          .map((line) => edits.find(([before]) => before === line.trim())?.[1] ?? line)
          .join('')
        if (next !== value) {
          await db.run(
            sql`UPDATE ${sql.identifier(table)} SET ${column} = ${next} WHERE id = ${id} AND ${column} = ${value}`,
          )
        }
      }
    }
  }
}

export async function down(): Promise<void> {
  // Keep editorial changes on rollback.
}
