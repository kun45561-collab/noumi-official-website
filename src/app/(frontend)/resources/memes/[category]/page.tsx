import { notFound } from 'next/navigation'
import {
  getMemesMetadata,
  MemesPage,
  type MemeSearchParams,
} from '@/components/site/memes/MemesPage'
import { MEME_CATEGORIES } from '@/lib/site/meme-categories'

type Props = {
  params: Promise<{ category: string }>
  searchParams: Promise<MemeSearchParams>
}

export const dynamicParams = false

export function generateStaticParams() {
  return MEME_CATEGORIES.filter(({ slug }) => slug).map(({ slug }) => ({ category: slug }))
}

async function resolveCategory(params: Props['params']) {
  const { category: slug } = await params
  const category = MEME_CATEGORIES.find((entry) => entry.slug === slug)
  if (!category) notFound()
  return category
}

export async function generateMetadata({ params, searchParams }: Props) {
  return getMemesMetadata(await resolveCategory(params), await searchParams)
}

export default async function Page({ params, searchParams }: Props) {
  return <MemesPage category={await resolveCategory(params)} search={await searchParams} />
}
