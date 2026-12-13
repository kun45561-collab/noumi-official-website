import { permanentRedirect } from 'next/navigation'
// Prompts now live with AI skills; keep the old address working.
export default function Page() {
  permanentRedirect('/resources/ai-skills')
}
