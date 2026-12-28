import { getCloudflareContext } from '@opennextjs/cloudflare'
import { z } from 'zod'
import catalog from '@/lib/site/free-library-catalog.json'
import proposals from '@/lib/site/proposal-edition.json'
import { libraryConsent, libraryPlacements } from '@/lib/site/library-subscription'

const resources = new Set([...catalog, ...proposals].map((item) => item.slug))
const subscription = z.strictObject({
  email: z.string().trim().max(254).toLowerCase().pipe(z.email()),
  resource: z
    .string()
    .max(180)
    .refine((slug) => resources.has(slug)),
  placement: z.enum(libraryPlacements),
  consent: z.literal(true),
})

export async function POST(request: Request) {
  const site = request.headers.get('sec-fetch-site')
  const origin = request.headers.get('origin')
  // HTTP intranet previews may not have Fetch Metadata headers.
  if (
    (site && site !== 'same-origin') ||
    !origin ||
    !URL.canParse(origin) ||
    new URL(origin).host !== request.headers.get('host')
  ) {
    return new Response(null, { status: 403 })
  }
  if (request.headers.get('content-type')?.split(';')[0].trim() !== 'application/json')
    return new Response(null, { status: 415 })
  if (Number(request.headers.get('content-length')) > 1024)
    return new Response(null, { status: 413 })

  const parsed = subscription.safeParse(await request.json().catch((): null => null))
  if (!parsed.success) return new Response(null, { status: 400 })

  const { email, resource, placement } = parsed.data
  try {
    const { env } = await getCloudflareContext({ async: true })
    // Preserve original consent and never reactivate an opt-out via a public form.
    // Return the same response for new and existing addresses.
    await env.D1.prepare(
      `INSERT INTO library_subscriptions (email, resource, placement, consent)
       VALUES (?, ?, ?, ?) ON CONFLICT(email) DO NOTHING`,
    )
      .bind(email, resource, placement, libraryConsent)
      .run()
    return new Response(null, { status: 204 })
  } catch (error) {
    console.error('[library-subscriptions] save failed', error)
    return new Response(null, { status: 503 })
  }
}
