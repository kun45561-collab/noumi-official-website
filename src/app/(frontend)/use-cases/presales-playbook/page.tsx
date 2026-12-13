import { permanentRedirect } from 'next/navigation'
import { PRESALES_PLAYBOOK_PATH } from '@/lib/site/usecase-library-routes'

export default function Page() {
  permanentRedirect(PRESALES_PLAYBOOK_PATH)
}
