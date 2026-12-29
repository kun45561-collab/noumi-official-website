import Link from 'next/link'
import { ConnectorWall } from './ConnectorWall'
import styles from './WorkflowCards.module.css'

export function WorkflowCards() {
  return (
    <section className={styles.cards} id="workflows" aria-label="Connections and automation">
      <article className={styles.connectors}>
        <h2>Connect all your tools</h2>
        <p>
          Find project files, emails, and messages across the tools you use every day, without
          switching apps.
        </p>
        <Link className="noumi-modern-cta" href="/plugins/connectors">
          Explore Connectors
        </Link>
        <ConnectorWall />
      </article>
      <article className={styles.skills}>
        <h2>
          Do it once. <span className={styles.gradientText}>Noumi learns it and repeats it.</span>
        </h2>
        <p>
          Noumi turns your workflow into a reusable skill. Run it on demand or set it to run on a
          scheduled task.
        </p>
        <Link className="noumi-modern-cta" href="/plugins/skills">
          Explore Skills
        </Link>
        <div className={styles.preview}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/assets/home/scheduled-tasks.webp"
            alt="Noumi scheduled tasks for competitor updates, Slack dashboard reports and database sync"
            width={1878}
            height={1154}
            loading="lazy"
          />
        </div>
      </article>
    </section>
  )
}
