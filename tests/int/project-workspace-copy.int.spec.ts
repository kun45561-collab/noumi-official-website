// @vitest-environment node
import { DatabaseSync, type SQLInputValue } from 'node:sqlite'
import type { SQL } from 'drizzle-orm'
import { SQLiteSyncDialect } from 'drizzle-orm/sqlite-core'
import { expect, it } from 'vitest'
import { up } from '@/migrations/20261230_140000_project_workspace_copy'
import pages from '@/lib/site/prototype/pages.json'
import { visibleQuestions } from '@/lib/site/page-evidence'
import { SITE_ENTITIES } from '@/lib/site/json-ld'

it('uses the project positioning in organization and visible FAQ answers', () => {
  const lead = 'Noumi is a specialized AI workspace for your project.'
  expect(SITE_ENTITIES[1].description.startsWith(lead)).toBe(true)
  const questions = visibleQuestions(pages['/faqs'].html)
  const answer = (name: string) => questions.find((q) => q.name === name)?.acceptedAnswer.text
  expect(answer('What is Noumi?')).toContain(lead)
  expect(answer('Who is Noumi built for?')).toContain(
    'people who turn complex requirements into project deliverables',
  )
  expect(answer('Do I need technical skills to use Noumi?')).toBe(
    'No. If you can write a message, you can use Noumi.',
  )
  expect(pages['/faqs'].html).toContain('href="/use-cases/journalist"')
})

it('updates both AI feeds without changing URLs, custom text or historical copies', async () => {
  const sqlite = new DatabaseSync(':memory:')
  const dialect = new SQLiteSyncDialect()
  const execute = (mode: 'all' | 'run') => (statement: SQL) => {
    const { sql, params } = dialect.sqlToQuery(statement)
    return sqlite.prepare(sql)[mode](...(params as SQLInputValue[]))
  }
  const args = { db: { all: execute('all'), run: execute('run') } } as unknown as Parameters<
    typeof up
  >[0]
  try {
    sqlite.exec(`
      CREATE TABLE llms (id INTEGER PRIMARY KEY, content TEXT, full_content TEXT);
      CREATE TABLE _llms_v (id INTEGER PRIMARY KEY, version_content TEXT, version_full_content TEXT, version__status TEXT, latest INTEGER);
    `)
    const category =
      '- **Product category:** AI workspace for presales and solution engineering work'
    const link = '[Use cases](https://noumi.ai/use-cases)'
    const old = category + '\r\n' + link
    const next = '- **Product category:** Specialized AI workspace for project work\r\n' + link
    const custom = category + ' and internal reviews'
    sqlite.prepare('INSERT INTO llms VALUES (1, ?, ?)').run(old, old)
    const insert = sqlite.prepare('INSERT INTO _llms_v VALUES (?, ?, ?, ?, ?)')
    insert.run(1, old, old, 'published', 0)
    insert.run(2, old, old, 'published', 0)
    insert.run(3, custom, old, 'draft', 1)
    await up(args)
    await up(args)
    expect(sqlite.prepare('SELECT content, full_content FROM llms').get()).toEqual({
      content: next,
      full_content: next,
    })
    expect(
      sqlite.prepare('SELECT version_content, version_full_content FROM _llms_v ORDER BY id').all(),
    ).toEqual([
      { version_content: old, version_full_content: old },
      { version_content: next, version_full_content: next },
      { version_content: custom, version_full_content: next },
    ])
  } finally {
    sqlite.close()
  }
})
