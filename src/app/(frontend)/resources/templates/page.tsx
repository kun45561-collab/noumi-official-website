import { FreeLibraryPage } from '@/components/site/free-library/FreeLibraryPage'
import { libraryMeta, type LibraryQuery } from '@/lib/site/free-library'

type Props = { searchParams: Promise<LibraryQuery> }

export async function generateMetadata({ searchParams }: Props) {
  return libraryMeta('templates', await searchParams)
}

export default async function Page({ searchParams }: Props) {
  return <FreeLibraryPage kind="templates" params={await searchParams} />
}
