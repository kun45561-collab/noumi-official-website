import { SaveDemo } from './Infographic'
export function Connector() {
  return (
    <div className="visual-frame frame-sage" style={{ cursor: 'default', marginBottom: '24px' }}>
      <div className="connector-grid">
        <div className="conn-card">
          <div
            style={{ fontSize: '12px', fontWeight: '700', color: '#20211f', marginBottom: '4px' }}
          >
            Connected Sources
          </div>
          <div style={{ fontSize: '11px', color: '#5c5d57', marginBottom: '10px' }}>
            Official Google verification approved
          </div>
          <div className="conn-row">
            <div className="conn-left">
              <span className="conn-ico" style={{ background: '#e8f0fe', color: '#1a73e8' }}>
                G
              </span>
              <span>Google Drive</span>
            </div>
            <span className="status-pill">✓ Verified</span>
          </div>
          <div className="conn-row">
            <div className="conn-left">
              <span className="conn-ico" style={{ background: '#e6f4ea', color: '#137333' }}>
                D
              </span>
              <span>Google Docs</span>
            </div>
            <span className="status-pill">✓ Verified</span>
          </div>
        </div>
        <div className="ui-window">
          <div className="ui-topbar">
            <span className="ui-file-title">Project Context · Acme Corp RFP</span>
            <span className="ui-chip">Synced</span>
          </div>
          <div className="ui-body" style={{ padding: '12px 14px' }}>
            <div style={{ fontSize: '11px', color: '#5c5d57', marginBottom: '8px' }}>
              Client materials pulled directly into workspace:
            </div>
            <div className="info-flow">
              <div className="info-row">
                <span className="info-dot" style={{ background: '#16794c' }}></span>
                <span>Acme_Security_Questionnaire.docx</span>
              </div>
              <div className="info-row">
                <span className="info-dot" style={{ background: '#16794c' }}></span>
                <span>Discovery_Call_Notes_Dec.gdoc</span>
              </div>
              <div className="info-row">
                <span className="info-dot" style={{ background: '#16794c' }}></span>
                <span>Pricing_Tiers_2026.xlsx</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
export function Workspace() {
  return (
    <div className="visual-frame frame-sky" style={{ cursor: 'default', marginBottom: '24px' }}>
      <div className="ws-layout">
        <div className="conn-card" style={{ padding: '12px 14px' }}>
          <div
            style={{
              fontSize: '11px',
              fontWeight: '700',
              color: '#5c5d57',
              textTransform: 'uppercase',
              letterSpacing: '0.05em',
              marginBottom: '6px',
            }}
          >
            Active Deals
          </div>
          <div className="ws-item active">
            <span>Acme Enterprise RFP</span>
            <span>14 files</span>
          </div>
          <div className="ws-item">
            <span>Nordic Cloud Migration</span>
            <span>9 files</span>
          </div>
          <div className="ws-item">
            <span>Fintech Security POC</span>
            <span>11 files</span>
          </div>
        </div>
        <div className="conn-card" style={{ padding: '14px 16px' }}>
          <div
            style={{ fontSize: '12px', fontWeight: '700', color: '#20211f', marginBottom: '4px' }}
          >
            Workspace Skills
          </div>
          <div style={{ fontSize: '11px', color: '#5c5d57', marginBottom: '10px' }}>
            Run tested workflows directly on current project files
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
            <span className="skill-pill">✦ RFP Gap Check</span>
            <span className="skill-pill">✦ Architecture Brief</span>
            <span className="skill-pill">✦ Security Matrix Draft</span>
            <span className="skill-pill">✦ Exec Summary</span>
          </div>
        </div>
      </div>
    </div>
  )
}
export function SaveExample() {
  return (
    <div
      className="visual-frame frame-sky"
      style={{ cursor: 'default', padding: '22px', margin: '18px 0 24px' }}
    >
      <div className="chat-reply-mock">
        <div
          style={{
            fontSize: '12px',
            color: '#82837c',
            textDecoration: 'line-through',
            marginBottom: '6px',
          }}
        >
          I searched your 4 RFP files and checked the deployment checklist. Here is what I found:
        </div>
        <div style={{ fontSize: '13px', color: '#20211f', fontWeight: '600', marginBottom: '4px' }}>
          Recommended Deployment Option: Dedicated VPC + SAML 2.0
        </div>
        <div style={{ fontSize: '12.5px', color: '#343632' }}>
          Meets all three regional data residency criteria and reduces onboarding timeline from 6
          weeks to 2 weeks.
        </div>
        <div className="chat-actions-bar">
          <span style={{ fontSize: '11px' }}>Copy · Helpful</span>
          <span>|</span>
          <SaveDemo />
          <span className="action-btn-mock">Summary</span>
          <span className="action-btn-mock">Infographic</span>
        </div>
      </div>
    </div>
  )
}
