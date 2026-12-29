import shared from './WorkflowCards.module.css'
import styles from './ExpertiseCards.module.css'

export function ExpertiseCards() {
  return (
    <section
      id="expertise-and-guidance"
      aria-label="Expertise and guidance"
      className={shared.cards + ' ' + styles.cards}
    >
      <article id="expertise" className={shared.paper + ' ' + styles.expertise}>
        <span className={styles.eyebrow + ' ' + shared.gradientText}>Domain Expertise</span>
        <h2>Specialized AI that understands your business.</h2>
        <p>
          Noumi grounds its recommendations in the industry standards and best practices relevant to
          your work.
        </p>
        <ul>
          <li>
            <strong>Clarify requirements</strong> with targeted follow-up questions.
          </li>
          <li>
            <strong>Check deliverables</strong> against industry standards.
          </li>
          <li>
            <strong>Verify claims</strong> against your files and published sources.
          </li>
        </ul>
      </article>
      <article className={shared.paper + ' ' + styles.guidance}>
        <span className={styles.eyebrow + ' ' + shared.gradientText}>Proactive Guidance</span>
        <h2>See what&apos;s missing. Suggest what&apos;s next.</h2>
        <p>
          With your goals and constraints in mind, Noumi flags potential issues and suggests
          improvements before you ask.
        </p>
        <ul>
          <li>
            <strong>Spot gaps</strong> in scope, ownership, or approvals.
          </li>
          <li>
            <strong>Flag risks</strong> that could delay delivery.
          </li>
          <li>
            <strong>Suggest next steps</strong> based on industry best practices.
          </li>
        </ul>
      </article>
    </section>
  )
}
