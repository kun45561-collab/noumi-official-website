// @vitest-environment node
import { DatabaseSync, type SQLInputValue } from 'node:sqlite'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { SQLiteSyncDialect } from 'drizzle-orm/sqlite-core'
import type { SQL } from 'drizzle-orm'
import { up } from '@/migrations/20261228_100000_page_changes'
import { queuePages, tracksProduction, site } from '@/lib/site/page-changes/ledger'
import { scanPages } from '@/lib/site/page-changes/scan'
import { fingerprint } from '@/lib/site/page-changes/fingerprint'
import { publicationFor } from '@/lib/site/page-changes/publication'
import { publicRoutes } from '@/lib/site/page-changes/inventory'
import worker from '../../worker'

let sqlite: DatabaseSync
// Run the real migration, bound queries and transactions in memory.
const db = {
  prepare(query: string) {
    const statement = sqlite.prepare(query)
    let params: SQLInputValue[] = []
    return {
      bind(...args: SQLInputValue[]) {
        params = args
        return this
      },
      all: () => ({ results: statement.all(...params) }),
      first: () => statement.get(...params) ?? null,
      run: () => statement.run(...params),
    }
  },
  batch(commands: { run: () => unknown }[]) {
    sqlite.exec('BEGIN')
    try {
      commands.forEach((c) => c.run())
      sqlite.exec('COMMIT')
    } catch (error) {
      sqlite.exec('ROLLBACK')
      throw error
    }
  },
} as unknown as D1Database

beforeEach(async () => {
  sqlite = new DatabaseSync(':memory:')
  const dialect = new SQLiteSyncDialect()
  await up({
    db: { run: (sql: SQL) => sqlite.exec(dialect.sqlToQuery(sql).sql) },
  } as unknown as Parameters<typeof up>[0])
})
afterEach(() => {
  sqlite.close()
  vi.restoreAllMocks()
})

const logs = () => sqlite.prepare('SELECT * FROM page_change_logs ORDER BY id').all()
const html = (copy: string) =>
  `<html><head><title>Page</title><meta name="description" content="Info"></head><body><main><h1>Header</h1><p>${copy}</p></main></body></html>`
const page = (text: string) =>
  new Response(html(text), { headers: { 'content-type': 'text/html' } })
const base: Parameters<typeof queuePages>[1] = {
  routes: ['/', '/blog', '/pricing'],
  deployment: 'v1',
  generation: null,
}
const read = async () => page('old')

describe('production page change ledger', () => {
  it('seeds once, handles concurrent delivery, preserves multiple edits and a rollback in one day', async () => {
    await queuePages(db, base)
    await scanPages(db, read, 1)
    await scanPages(db, read)
    expect(logs()).toEqual([])
    const routes = [
      ...base.routes,
      '/blog/test',
      '/blog/test/',
      '//bad.invalid',
      '/api/key',
      '/admin',
      '/ingest',
      '/blog/test?preview=1',
    ]
    const values = ['A', 'B', 'A', 'A']
    for (const [i, copy] of values.entries()) {
      await queuePages(db, {
        ...base,
        routes,
        generation: String(i),
        publication: publicationFor('blog-posts', { slug: 'test' }, i === 1),
      })
      const fetchPage = async (url: string) => page(url.endsWith('/test') ? copy : 'old')
      await Promise.all([scanPages(db, fetchPage), scanPages(db, fetchPage)])
    }
    expect(logs().map((l) => [l.url, l.module, l.change_type, l.source])).toEqual([
      [site + '/blog/test', 'blog', 'new', 'cms'],
      [site + '/blog/test', 'blog', 'updated', 'mcp'],
      [site + '/blog/test', 'blog', 'updated', 'cms'],
    ])
    expect(logs()[1].changed_fields).toBe('["body"]')
    expect(logs()[0].content_hash).toBe(logs()[2].content_hash)
    expect(new Set(logs().map((l) => l.release_id)).size).toBe(3)
    expect(sqlite.prepare('SELECT count(*) n FROM page_change_state').get()?.n).toBe(4)
  })

  it('confirms consecutive CMS and MCP versions without waiting for the full crawl', async () => {
    await queuePages(db, base)
    await scanPages(db, read)
    for (const value of ['first', 'second', 'third']) {
      const run = await queuePages(db, {
        ...base,
        generation: value,
        publication: publicationFor('pricing-page', {}, value === 'second'),
      })
      expect(run.hasPriority).toBe(true)
      const probe = vi.fn(async () => page(value))
      expect((await scanPages(db, probe, 8, true)).pending).toBe(2)
      expect(probe).toHaveBeenCalledExactlyOnceWith(site + '/pricing')
    }
    expect(logs().map((row) => row.source)).toEqual(['cms', 'mcp', 'cms'])
  })

  it('retries an incomplete streaming plugin response without counting the loading screen', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    await queuePages(db, base)
    await scanPages(db, read)
    await queuePages(db, { ...base, routes: [...base.routes, '/plugins'] })
    const pending = await scanPages(db, async (url) =>
      url.endsWith('/plugins') ? page('Loading page content') : read(),
    )
    expect(pending.pending).toBe(1)
    expect(logs()).toHaveLength(0)
  })

  it('skips redirects and 404s, retries transient failures and distinguishes deploy from reconciliation', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    await queuePages(db, base)
    await scanPages(db, async (url) =>
      url.endsWith('pricing') ? new Response(null, { status: 404 }) : read(),
    )
    const next = { ...base, deployment: 'v2', routes: [...base.routes, '/redirect'] }
    await queuePages(db, next)
    const progress = await scanPages(db, async (url) =>
      url.endsWith('redirect')
        ? Response.redirect(site)
        : url.endsWith('pricing')
          ? new Response(null, { status: 503 })
          : read(),
    )
    expect(progress.pending).toBe(1)
    expect(logs()).toEqual([])
    await scanPages(db, read)
    await queuePages(db, next)
    await scanPages(db, async (url) =>
      url.endsWith('redirect')
        ? Response.redirect(site)
        : url.endsWith('pricing')
          ? page('change')
          : read(),
    )
    expect(logs().map((l) => [l.change_type, l.source])).toEqual([
      ['new', 'deploy'],
      ['updated', 'reconcile'],
    ])
  })

  it('rejects stale responses and never advances state after a failed log insert', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    await queuePages(db, base)
    await scanPages(db, read)
    await queuePages(db, { ...base, deployment: 'v2' })
    await scanPages(db, async (url) => {
      if (!url.endsWith('pricing')) return read()
      await queuePages(db, { ...base, deployment: 'v3' })
      return page('stale')
    })
    sqlite.exec(
      "CREATE TRIGGER fail BEFORE INSERT ON page_change_logs BEGIN SELECT RAISE(ABORT,'fail'); END",
    )
    const current = async (url: string) => (url.endsWith('pricing') ? page('current') : read())
    await scanPages(db, current)
    expect(logs()).toEqual([])
    sqlite.exec('DROP TRIGGER fail')
    await scanPages(db, current)
    expect(logs()).toHaveLength(1)
    expect(logs()[0].content_hash).toBe((await fingerprint(html('current'))).hash)
  })

  it('ignores chrome, tracking scripts and styling, but detects metadata, images, links and headings', async () => {
    const sample = html('a b')
    const first = await fingerprint(sample)
    expect(
      await fingerprint(
        html('a    b').replace(
          '<body>',
          `<body><div class="official-persistent-header">Menu</div><script>version</script><footer>new</footer><section id="final-cta">Try</section><style>p{}</style>`,
        ),
      ),
    ).toEqual(first)
    for (const other of [
      sample.replace('Page', 'Other'),
      sample.replace('Info', 'Updated'),
      sample.replace('Header', 'Title'),
      html('a b<img src="/a.png">'),
      html('<a href="/pricing">a b</a>'),
    ]) {
      expect((await fingerprint(other)).hash).not.toBe(first.hash)
    }
    await expect(fingerprint('<html/>')).rejects.toThrow()
  })

  it('reads published HTML through the Worker without inheriting preview cookies', async () => {
    sqlite.exec(
      'CREATE TABLE redirects ("from" TEXT, resolved_target TEXT, type TEXT, _status TEXT)',
    )
    await queuePages(db, base)
    await scanPages(db, read)
    await queuePages(db, {
      ...base,
      generation: '2',
      publication: publicationFor('pricing-page', {}, true),
    })
    let dirty = true
    const env = {
      D1: db,
      CF_VERSION_METADATA: { id: 'v1' },
      OFFICIAL_SNAPSHOT_REFRESH_ORIGIN: site,
      OFFICIAL_SNAPSHOT_REFRESH_TOKEN: 'private',
      R2: {
        get: async (key: string) => {
          if (key.endsWith('dirty.json')) return dirty ? {} : null
          if (key.endsWith('revision.json')) return { json: async () => ({ revision: 'v2' }) }
          return {
            customMetadata: { revision: 'v2' },
            text: async () => html(key.endsWith('/pricing/index.html') ? 'changed' : 'old'),
          }
        },
      },
    } as unknown as Cloudflare.Env
    const scan = () =>
      worker.fetch(
        new Request(site + '/api/site/page-changes/scan', {
          method: 'POST',
          headers: { authorization: 'Bearer private', cookie: '__next_preview_data=1' },
        }),
        env,
        { waitUntil: vi.fn() } as unknown as ExecutionContext,
      )
    expect((await scan()).status).toBe(409)
    expect(logs()).toEqual([])
    dirty = false
    expect(await (await scan()).json()).toEqual({ pending: 0, failed: 0 })
    expect(logs()).toEqual([
      expect.objectContaining({ url: site + '/pricing', source: 'mcp', change_type: 'updated' }),
    ])
  })

  it('covers code catalogues and denies the scan endpoint outside authenticated production requests', async () => {
    const routes = publicRoutes(['/blog/test'])
    expect(routes).toEqual(
      expect.arrayContaining([
        '/plugins',
        '/resources',
        '/resources?page=2',
        '/blog/test',
        '/resources/memes',
        '/security',
        '/use-cases-library/files/requirements-package',
      ]),
    )
    const env = {
      OFFICIAL_SNAPSHOT_REFRESH_ORIGIN: site,
      CF_VERSION_METADATA: { id: '123' },
      OFFICIAL_SNAPSHOT_REFRESH_TOKEN: 'internal',
    } as Cloudflare.Env
    expect(tracksProduction(env)).toBe(true)
    for (const app of ['local', 'staging', 'production']) {
      const response = await worker.fetch(
        new Request(site + '/api/site/page-changes/scan', { method: 'POST' }),
        { ...env, APP_ENV: app },
        {} as ExecutionContext,
      )
      expect(response.status).toBe(app === 'production' ? 401 : 404)
    }
  })
})
