import 'server-only'
import { getCloudflareContext } from '@opennextjs/cloudflare'

import { tracksProduction } from './page-changes/ledger'
import defaults from '../../../public/assets/home/headlands/models.json'
import { normalizeHomeModels, type HomeModelSettings } from './home-model-options'

async function storage() {
  const { env } = await getCloudflareContext({ async: true })
  // The production Worker has no APP_ENV binding. Only use its storage key on the verified site.
  const environment = env.APP_ENV || (tracksProduction(env) ? 'production' : process.env.APP_ENV)
  if (!environment || !/^[a-zA-Z0-9_-]+$/.test(environment)) throw new Error('Missing environment')
  return { bucket: env.R2, key: 'site-settings/home-models/' + environment + '.json' }
}

export async function readHomeModels(): Promise<HomeModelSettings> {
  const { bucket, key } = await storage()
  const object = await bucket.get(key)
  const models = normalizeHomeModels(object ? await object.json() : defaults)
  if (!models) throw new Error('Invalid homepage model list')
  return { models, version: object?.etag ?? 'default' }
}

// Conditional writes protect both the initial creation and subsequent edits by other admins.
export async function writeHomeModels(input: unknown, version: unknown) {
  const models = normalizeHomeModels(input)
  if (!models || typeof version !== 'string' || !/^[a-zA-Z0-9_-]{1,100}$/.test(version))
    return { error: 'invalid_models' } as const
  const { bucket, key } = await storage()
  const saved = await bucket.put(key, JSON.stringify(models), {
    onlyIf: version === 'default' ? { etagDoesNotMatch: '*' } : { etagMatches: version },
    httpMetadata: { contentType: 'application/json' },
  })
  if (!saved) return { error: 'version_conflict' } as const
  return { models, version: saved.etag }
}
