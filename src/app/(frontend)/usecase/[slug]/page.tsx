import { permanentRedirect } from 'next/navigation'
import { libraryPath } from '@/lib/site/usecase-library-routes'

export default async function Page({ params }: { params: Promise<{slug: string}> }) {
  permanentRedirect(libraryPath((await params).slug))
}
