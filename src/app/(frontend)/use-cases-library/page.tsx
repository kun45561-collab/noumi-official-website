import { LibraryPage, libraryMetadata } from '@/components/site/usecase-library/LibraryPage'
type Props = { searchParams: Promise<{q?: string | string[]}> }
function text(q?: string | string[]) { return (Array.isArray(q) ? q[0] : q) || '' }
export async function generateMetadata({searchParams}: Props) {
  return libraryMetadata('all', text((await searchParams).q))
}
export default function Page() {
  return <LibraryPage slug="all" />
}
