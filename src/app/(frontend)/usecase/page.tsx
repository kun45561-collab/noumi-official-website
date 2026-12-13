import { permanentRedirect } from 'next/navigation'
import { USECASE_LIBRARY_PATH } from '@/lib/site/usecase-library-routes'

export default function Page() {
  permanentRedirect(USECASE_LIBRARY_PATH)
}
