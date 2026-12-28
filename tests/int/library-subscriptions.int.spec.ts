// @vitest-environment node
import { beforeEach, expect, it, vi } from 'vitest'
import { POST } from '@/app/api/site/library-subscriptions/route'
import { libraryConsent } from '@/lib/site/library-subscription'

const { bind, run } = vi.hoisted(() => ({ bind: vi.fn(), run: vi.fn() }))
vi.mock('@opennextjs/cloudflare', () => ({
  getCloudflareContext: async () => ({ env: { D1: { prepare: () => ({ bind }) } } }),
}))
beforeEach(() => {
  bind.mockReset().mockReturnValue({ run })
  run.mockReset()
})

function submit(changes = {}, origin = 'https://noumi.test') {
  return POST(
    new Request('https://noumi.test/api/site/library-subscriptions', {
      method: 'POST',
      headers: { origin, host: 'noumi.test', 'content-type': 'application/json' },
      body: JSON.stringify({
        email: '  Test@Example.org ',
        resource: 'rfp-compliance-matrix-template',
        placement: 'card',
        consent: true,
        ...changes,
      }),
    }),
  )
}

it('stores normalized addresses with a known source and the consent wording, returning no PII', async () => {
  const result = await submit()
  expect(result.status).toBe(204)
  expect(await result.text()).toBe('')
  expect(bind).toHaveBeenCalledWith(
    'test@example.org',
    'rfp-compliance-matrix-template',
    'card',
    libraryConsent,
  )
})
it('accepts the canonical slug for a proposal download and rejects its retired alias', async () => {
  const resource = 'software-pilot-approval-brief'
  expect((await submit({ resource })).status).toBe(204)
  expect(bind).toHaveBeenCalledWith('test@example.org', resource, 'card', libraryConsent)
  expect(
    (await submit({ resource: 'executive-approval-brief-for-a-software-proposal' })).status,
  ).toBe(400)
  expect(bind).toHaveBeenCalledTimes(1)
})

it('rejects unsolicited and invalid submissions before touching the database', async () => {
  for (const input of [
    { consent: false },
    { consent: undefined },
    { email: '' },
    { email: 'invalid' },
    { placement: 'other' },
    { resource: 'unknown' },
    { status: 'subscribed' },
  ]) {
    expect((await submit(input)).status).toBe(400)
  }
  expect((await submit({}, 'https://example.net')).status).toBe(403)
  expect(bind).not.toHaveBeenCalled()
})
it('lets the browser distinguish a failed save from a successful download', async () => {
  run.mockRejectedValueOnce(new Error('unavailable'))
  expect((await submit()).status).toBe(503)
})
