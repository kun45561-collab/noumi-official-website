import { catalogue } from '@/lib/site/free-library-cards'

// Public, versioned card data only. Never cache an error or attach a search term.
export function GET(request: Request) {
  const { version, body } = catalogue()
  const valid = new URL(request.url).searchParams.get('v') === version
  return new Response(valid ? body : null, {
    status: valid ? 200 : 404,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': valid ? 'public, max-age=31536000, immutable' : 'no-store',
      'X-Robots-Tag': 'noindex',
    },
  })
}
