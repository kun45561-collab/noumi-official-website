import styles from './hub.module.css'

const views = ['Matrix', 'Proposal', 'Slides']
const requirements = [
  ['01', 'SAML single sign-on', 'Supported', 'Security §2'],
  ['02', 'Role-based access', 'Supported', 'Admin §4'],
  ['03', 'EU data residency', 'Review', 'DPA §3'],
  ['04', 'SCIM provisioning', 'Open', 'No evidence'],
]

/** Native radio buttons keep all three examples usable before hydration. */
export function OutputPreview() {
  return (
    <fieldset className={styles.preview}>
      <legend className="fl-sr">Preview an example RFP response in three formats</legend>
      {views.map((view, i) => (
        <input
          className="fl-sr"
          type="radio"
          name="feature-output"
          id={'output-' + i}
          key={view}
          defaultChecked={i === 0}
        />
      ))}
      <div className={styles.stack}>
        <div className={styles.sheet}>
          <div className={styles.matrix}>
            <div className={styles.fileTitle}>
              <span className={styles.fileIcon} aria-hidden="true">
                X
              </span>
              RFP compliance matrix
            </div>
            <table aria-label="Example compliance review">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Requirement</th>
                  <th>Status</th>
                  <th>Evidence</th>
                </tr>
              </thead>
              <tbody>
                {requirements.map(([id, name, status, source]) => (
                  <tr key={id}>
                    <td>{id}</td>
                    <th scope="row">{name}</th>
                    <td>
                      <span className={styles.status} data-status={status}>
                        {status}
                      </span>
                    </td>
                    <td>{source}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className={styles.proposal}>
            <div className={styles.fileTitle}>
              <span className={styles.fileIcon} aria-hidden="true">
                W
              </span>
              Solution proposal
            </div>
            <strong>Identity and access</strong>
            <p>Employees can sign in with SAML. Administrators can assign permissions by role.</p>
            <p>
              <b>Before sign-off</b> Confirm the hosting region with legal and ask engineering for
              evidence of SCIM provisioning.
            </p>
          </div>
          <div className={styles.slides}>
            <div className={styles.fileTitle}>
              <span className={styles.fileIcon} aria-hidden="true">
                P
              </span>
              Customer review deck
            </div>
            <strong>Security review</strong>
            <div className={styles.metrics}>
              <div>
                <b>2</b>Supported
              </div>
              <div>
                <b>1</b>In review
              </div>
              <div>
                <b>1</b>Open
              </div>
            </div>
            <p>Next steps · Verify EU hosting and SCIM support.</p>
          </div>
        </div>
      </div>
      <div className={styles.switcher}>
        {views.map((view, i) => (
          <label key={view} htmlFor={'output-' + i}>
            {view}
          </label>
        ))}
      </div>
    </fieldset>
  )
}
