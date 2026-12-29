import { publicPath } from '../managed-routing'

export const site = 'https://noumi.ai'

export function tracksProduction(
  env: Pick<Cloudflare.Env, 'APP_ENV' | 'CF_VERSION_METADATA' | 'OFFICIAL_SNAPSHOT_REFRESH_ORIGIN'>,
) {
  return Boolean(
    env.CF_VERSION_METADATA?.id &&
    (!env.APP_ENV || env.APP_ENV === 'production') &&
    env.OFFICIAL_SNAPSHOT_REFRESH_ORIGIN === site,
  )
}

export type Publication = { source: 'cms' | 'mcp'; paths: string[] }

export function pageModule(path: string) {
  if (/^\/blog\/whats-new(\/|$)/.test(path)) return 'whats-new'
  if (/^\/resources\/memes(\/|$)/.test(path)) return 'memes'
  if (/^\/use-cases-(library|playbook)(\/|$)/.test(path)) return 'use-cases'
  return path.split('/')[1] || 'home'
}

export function pageURL(path: string) {
  try {
    // These canonical pagination URLs are published as separate pages in sitemap.xml.
    if (/^\/resources(?:\/(?:templates|ai-skills))?\?page=[1-9]\d*$/.test(path)) return site + path
    if (!path.startsWith('/') || /[?#]/.test(path)) return null
    const url = new URL(publicPath(path), site)
    if (url.origin !== site || /^\/(ingest|go|invite)(\/|$)/.test(url.pathname)) return null
    if (/^\/(?:protected|not-found|templates|template-info)(\/|$)/.test(url.pathname)) return null
    return url.href
  } catch {
    return null
  }
}

export async function lastRun(db: D1Database) {
  return db
    .prepare(
      'SELECT deployment, generation, started_at FROM page_change_runs ORDER BY id DESC LIMIT 1',
    )
    .first<{ deployment: string; generation: string | null; started_at: string }>()
}

export async function queuePages(
  db: D1Database,
  input: {
    routes: string[]
    deployment: string
    generation: string | null
    publication?: Publication
  },
) {
  const previous = await lastRun(db)
  const publication =
    input.generation && previous?.generation !== input.generation ? input.publication : undefined
  const source =
    previous?.deployment !== input.deployment ? 'deploy' : publication?.source || 'reconcile'
  const urls = new Set(input.routes.map(pageURL).filter((u): u is string => Boolean(u)))
  if (!urls.has(site + '/') || !urls.has(site + '/blog'))
    throw new Error('Missing public route inventory')
  const priority = new Set(publication?.paths.map(pageURL))
  const releaseId = crypto.randomUUID()
  // Seed the whole initial inventory atomically, even if scanning spans many invocations.
  // Keep pending work from an earlier release unless the URL itself was republished.
  await db.batch([
    db
      .prepare(
        `INSERT INTO page_change_runs(release_id,deployment,generation,started_at,source)
      VALUES (?,?,?,?,?)`,
      )
      .bind(releaseId, input.deployment, input.generation, new Date().toISOString(), source),
    db
      .prepare(
        `INSERT INTO page_change_state(url,run_id,baseline,priority)
      SELECT item.value,r.id,r.id=1,0 FROM json_each(?) item JOIN page_change_runs r ON r.release_id=?
      WHERE true ON CONFLICT(url) DO UPDATE SET run_id=excluded.run_id, pending=1, priority=0, attempts=0
      WHERE page_change_state.pending=0 OR page_change_state.attempts>=3 OR ?='deploy'`,
      )
      .bind(JSON.stringify([...urls]), releaseId, source),
    db
      .prepare(
        `UPDATE page_change_state SET priority=1, attempts=0, pending=1,
        run_id=(SELECT id FROM page_change_runs WHERE release_id=?)
        WHERE url IN (SELECT value FROM json_each(?))`,
      )
      .bind(releaseId, JSON.stringify([...priority].filter((u) => urls.has(u)))),
  ])
  return { releaseId, hasPriority: priority.size > 0 }
}

// Confirm the directly affected pages while the refresh lock still protects this version.
// The Worker performs fresh anonymous routing and keeps failed checks queued for Cron.
export async function confirmPublication(token: string | undefined) {
  if (!token) return
  try {
    const response = await fetch(site + '/api/site/page-changes/scan?priority=1', {
      headers: { Authorization: 'Bearer ' + token },
      method: 'POST',
      redirect: 'error',
      signal: AbortSignal.timeout(8000),
    })
    await response.body?.cancel()
    if (!response.ok) console.warn('[page-changes] deferred page verification', response.status)
  } catch {
    console.warn('[page-changes] priority check deferred to background verification')
  }
}
