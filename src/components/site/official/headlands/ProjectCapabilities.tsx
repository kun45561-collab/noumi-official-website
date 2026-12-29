import { ProjectCards } from './ProjectCards'
import './capabilities.css'

export function ProjectCapabilities() {
  return (
    <div className="project-chapters folio">
      <article
        className="folio-chapter folio-band"
        id="guidance"
        aria-labelledby="guidance-heading"
      >
        <div className="execution-head">
          <span>Project &amp; Context Management</span>
        </div>
        <div className="project-stack">
          <div className="project-stack-start">
            <div className="folio-copy">
              <h2 id="guidance-heading">Noumi manages the project and docs for you</h2>
            </div>
          </div>
          <ProjectCards />
        </div>
      </article>
    </div>
  )
}
