import { getBannerFeed } from '@/lib/site/banner-feed'

export const dynamic = 'force-dynamic'
export async function GET() {
  const headers = { 'Cache-Control': 'no-store' }
  try {
    return Response.json(await getBannerFeed(), { headers })
  } catch {
    return new Response(null, { status: 503, headers })
  }
}
