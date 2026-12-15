import Link from 'next/link'
import styles from './NextSteps.module.css'

const routes = {
  about: [
    ['See what Noumi does', '/features'],
    ['Find Noumi across the web', '/links'],
    ['Contact the team', '/contact'],
  ],
  contact: [
    ['About us', '/about'],
    ['Read the FAQ', '/faqs'],
    ['Directory listings', '/links'],
  ],
  pricing: [
    ['Compare features', '/features'],
    ['Read the FAQ', '/faqs'],
    ['Contact us', '/contact'],
  ],
  security: [
    ['Privacy policy', '/privacy'],
    ['Security FAQs', '/faqs#privacy-data'],
    ['Contact us', '/contact'],
  ],
  privacy: [
    ['Security controls', '/security'],
    ['Data FAQs', '/faqs#privacy-data'],
    ['Contact us', '/contact'],
  ],
  terms: [
    ['Review plans', '/pricing'],
    ['Security controls', '/security'],
    ['Contact us', '/contact'],
  ],
  links: [
    ['About Noumi', '/about'],
    ['Product features', '/features'],
    ['Contact us', '/contact'],
  ],
  blog: [
    ['Presales playbook', '/use-cases'],
    ['Reporting workflow', '/use-cases/journalist'],
    ['Free Library', '/resources'],
  ],
} as const

export function NextSteps({ page }: { page: keyof typeof routes }) {
  return (
    <nav className={styles.links} aria-label="Related pages">
      {routes[page].map(([label, href]) => (
        <Link key={href} href={href} prefetch={false}>
          {label}
          <span aria-hidden="true"> ↗</span>
        </Link>
      ))}
    </nav>
  )
}
