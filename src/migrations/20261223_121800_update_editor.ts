import { sql, type MigrateUpArgs, type MigrateDownArgs } from '@payloadcms/db-d1-sqlite'
type Section = {
  id?: string | number | null
  kind: string
  heading?: string | null
  body?: string | null
  asset_id?: number | null
  demo?: string | null
  href?: string | null
}
function element(type: string, children: unknown[], extra: Record<string, unknown> = {}) {
  return { type, children, indent: 0, direction: 'ltr', format: '', version: 1, ...extra }
}
function text(line: string) {
  return line
    .split(/(\*\*[^*]+\*\*)/g)
    .filter(Boolean)
    .map((part) => {
      const bold = part.startsWith('**') && part.endsWith('**') && part.length > 4
      return {
        type: 'text',
        version: 1,
        text: bold ? part.slice(2, -2) : part,
        format: bold ? 1 : 0,
        detail: 0,
        mode: 'normal',
        style: '',
      }
    })
}
export function toEditor(rows: Section[]) {
  const content: unknown[] = []
  for (const row of rows) {
    const lines = (row.body || '')
      .split(/\r?\n/)
      .map((s) => s.trim())
      .filter(Boolean)
    if (row.kind === 'section' || row.kind === 'steps')
      content.push(element('heading', text(row.heading || ''), { tag: 'h2' }))
    if (row.kind === 'steps') {
      content.push(
        element(
          'list',
          lines.map((s, i) => element('listitem', text(s), { value: i + 1 })),
          { listType: 'bullet', tag: 'ul', start: 1 },
        ),
      )
    } else if (row.kind === 'section' || row.kind === 'paragraph') {
      lines.forEach((s) => content.push(element('paragraph', text(s))))
    } else if (row.kind === 'link') {
      content.push(
        element('paragraph', [
          element('link', text(row.heading || ''), {
            version: 3,
            fields: { linkType: 'custom', url: row.href, newTab: false },
          }),
        ]),
      )
    } else if (row.kind === 'media') {
      if (row.asset_id)
        content.push({
          type: 'upload',
          version: 3,
          relationTo: 'media',
          value: row.asset_id,
          fields: null,
          format: '',
        })
    } else if (['scenario', 'note', 'demo'].includes(row.kind)) {
      const fields =
        row.kind === 'demo'
          ? { blockType: 'updateDemo', demo: row.demo }
          : {
              blockType: row.kind === 'note' ? 'updateNote' : 'updateExample',
              heading: row.heading,
              body: row.body,
            }
      content.push({
        type: 'block',
        version: 2,
        format: '',
        fields: {
          id: row.id ? String(row.id) : crypto.randomUUID().replaceAll('-', '').slice(0, 24),
          ...fields,
        },
      })
    } else throw Error('Unknown What’s New block type')
  }
  return { root: element('root', content) }
}
export async function up({ db }: MigrateUpArgs) {
  // Convert each saved revision separately. Do not publish drafts or change timestamps.
  for (const [parent, sections, column, key] of [
    ['whats_new', 'whats_new_sections', 'article', 'id'],
    ['_whats_new_v', '_whats_new_v_version_sections', 'version_article', '_uuid'],
  ]) {
    const table = sql.raw(parent),
      field = sql.raw(column)
    const columns = await db.all<{ name: string }>(sql`PRAGMA table_info(${table})`)
    if (!columns.some((x) => x.name === column))
      await db.run(sql`ALTER TABLE ${table} ADD ${field} text`)
    const docs = await db.all<{ id: number }>(sql`SELECT id FROM ${table} WHERE ${field} IS NULL`)
    for (const doc of docs) {
      const rows = await db.all<Section>(
        sql`SELECT ${sql.raw(key)} AS id,kind,heading,body,asset_id,demo,href FROM ${sql.raw(sections)} WHERE _parent_id=${doc.id} ORDER BY _order`,
      )
      if (rows.length)
        await db.run(
          sql`UPDATE ${table} SET ${field}=${JSON.stringify(toEditor(rows))} WHERE id=${doc.id} AND ${field} IS NULL`,
        )
    }
  }
}
export async function down({ db }: MigrateDownArgs) {
  await db.run(sql`ALTER TABLE _whats_new_v DROP COLUMN version_article`)
  await db.run(sql`ALTER TABLE whats_new DROP COLUMN article`)
}
