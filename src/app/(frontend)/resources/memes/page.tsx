import {
  getMemesMetadata,
  MemesPage,
  type MemeSearchParams,
} from '@/components/site/memes/MemesPage'
import { MEME_CATEGORIES } from '@/lib/site/meme-categories'

type Props = { searchParams: Promise<MemeSearchParams> }
const all = MEME_CATEGORIES[0]

export async function generateMetadata({ searchParams }: Props) {
  return getMemesMetadata(all, await searchParams)
}

export default async function Page({ searchParams }: Props) {
  return <MemesPage category={all} search={await searchParams} />
}
