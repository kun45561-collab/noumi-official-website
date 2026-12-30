import Link from 'next/link'
import { ConnectorWall } from './ConnectorWall'
import { HomePreview } from './HomePreview'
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
          <HomePreview
            name="tasks"
            widths={[768, 1120, 1440, 1878]}
            sizes="(max-width: 900px) min(96.2vw, 683px), min(47.4vw, 683px)"
            src="/assets/home/scheduled-tasks.webp"
            alt="Noumi scheduled tasks for competitor updates, Slack dashboard reports and database sync"
            width={1878}
            height={1154}
          />
        </div>
      </article>
    </section>
  )
}
