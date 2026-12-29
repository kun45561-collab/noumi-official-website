import { hasCompletePluginContent } from '../html-snapshot-policy'
import { fingerprint } from './fingerprint'
import { pageModule, site } from './ledger'

type Job = { url: string; run_id: number; attempts: number }

async function record(db: D1Database, job: Job, html: string) {
  const { hash, fieldHashes } = await fingerprint(html)
  const time = new Date().toISOString()
  // D1 batch is transactional. The pending/run guard fences concurrent retries and older responses.
  await db.batch([
    db
      .prepare(
        `INSERT INTO page_change_logs
        (url,module,change_type,effective_at,source,changed_fields,content_hash,release_id)
      SELECT s.url,?,CASE WHEN s.content_hash IS NULL THEN 'new' ELSE 'updated' END,?,r.source,
        (SELECT json_group_array(f.key) FROM json_each(?) f
         WHERE f.value IS NOT json_extract(s.field_hashes,'$.' || f.key)),?,r.release_id
      FROM page_change_state s JOIN page_change_runs r ON r.id=s.run_id
      WHERE s.url=? AND s.run_id=? AND s.pending=1 AND s.baseline=0 AND s.content_hash IS NOT ?`,
      )
      .bind(
        pageModule(new URL(job.url).pathname),
        time,
        fieldHashes,
        hash,
        job.url,
        job.run_id,
        hash,
      ),
    db
      .prepare(
        `UPDATE page_change_state SET content_hash=?,field_hashes=?,checked_at=?,baseline=0,pending=0
      WHERE url=? AND run_id=? AND pending=1`,
      )
      .bind(hash, fieldHashes, time, job.url, job.run_id),
  ])
}

export async function scanPages(
  db: D1Database,
  read: (url: string) => Promise<Response>,
  limit = 8,
  priorityOnly = false,
) {
  const { results } = await db
    .prepare(
      `SELECT url,run_id,attempts FROM page_change_state
    WHERE pending=1 AND attempts<3 AND priority>=? ORDER BY priority DESC,attempts,run_id ASC LIMIT ?`,
    )
    .bind(priorityOnly ? 1 : 0, limit)
    .all<Job>()
  async function scan(job: Job) {
    try {
      if (new URL(job.url).origin !== site) throw new Error('Unexpected page origin')
      const response = await read(job.url)
      if ([301, 302, 303, 307, 308, 404, 410].includes(response.status)) {
        await response.body?.cancel()
        // A missing/redirected URL isn't a public baseline. Preserve any known history.
        await db
          .prepare(
            'UPDATE page_change_state SET pending=0,baseline=0 WHERE url=? AND run_id=? AND pending=1',
          )
          .bind(job.url, job.run_id)
          .run()
        return
      }
      if (response.status !== 200 || !response.headers.get('content-type')?.includes('text/html')) {
        await response.body?.cancel()
        throw new Error('Unexpected page response: ' + response.status)
      }
      const html = await response.text()
      if (new URL(job.url).pathname.startsWith('/plugins') && !hasCompletePluginContent(html)) {
        throw new Error('Incomplete plugin page')
      }
      await record(db, job, html)
    } catch (error) {
      console.error('[page-changes] verification failed', job.url, error)
      await db
        .prepare(
          'UPDATE page_change_state SET attempts=attempts+1 WHERE url=? AND run_id=? AND pending=1 AND attempts=?',
        )
        .bind(job.url, job.run_id, job.attempts)
        .run()
    }
  }
  for (let i = 0; i < results.length; i += 3) await Promise.all(results.slice(i, i + 3).map(scan))
  return db
    .prepare(
      `SELECT count(*) AS pending, count(*) FILTER (WHERE attempts>=3) AS failed
    FROM page_change_state WHERE pending=1`,
    )
    .first<{ pending: number; failed: number }>()
}
