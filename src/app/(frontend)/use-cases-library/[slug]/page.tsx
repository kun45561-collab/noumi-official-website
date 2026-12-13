import { LibraryPage, libraryMetadata } from '@/components/site/usecase-library/LibraryPage'
import { permanentRedirect } from 'next/navigation'
import { USECASE_LIBRARY_PATH } from '@/lib/site/usecase-library-routes'
type Props = { params:Promise<{slug:string}>; searchParams:Promise<{q?:string|string[]}> }
function text(q?:string|string[]){return (Array.isArray(q)?q[0]:q)||''}
export async function generateMetadata({params,searchParams}:Props){
  return libraryMetadata((await params).slug,text((await searchParams).q))
}
export default async function Page({params}:Props){
  const {slug}=await params
  if(slug==='all') permanentRedirect(USECASE_LIBRARY_PATH)
  return <LibraryPage slug={slug} />
}
