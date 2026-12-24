'use client'
import { useState } from 'react'
export function Infographic({ interactive = false }: { interactive?: boolean }) {
  const [busy, setBusy] = useState(false)
  return (
    <>
      <div
        className="visual-frame frame-lavender"
        style={{ cursor: 'default', marginBottom: '16px' }}
      >
        <div className="ui-split">
          <div className="ui-window">
            <div className="ui-topbar">
              <span className="ui-file-title">📄 Q1_Enterprise_RFP_Spec.md</span>
              <span className="ui-topbar-icons">
                <span className="ui-chip">Summary</span>
                <span className="ui-chip ui-chip-active">Infographic</span>
              </span>
            </div>
            <div className="ui-body">
              <div className="ui-doc-h">3.2 Deployment &amp; Compliance Requirements</div>
              <p style={{ marginBottom: '6px' }}>
                <span className="ui-highlight">
                  The proposed architecture shall support isolated tenant storage, SSO via SAML 2.0,
                  and automated audit log export within 48 hours across three regional zones.
                </span>
              </p>
              <div className="ui-toolbar">
                <span>Quote to Chat</span>
                <span>|</span>
                <span>Summary</span>
                <span>|</span>
                <span className="tb-hl">✦ Infographic</span>
              </div>
              <p style={{ color: '#82837c', fontSize: '11px' }}>
                Only supports Markdown documents; both full-doc and highlighted excerpts work.
              </p>
            </div>
          </div>

          <div className={busy ? 'infographic-card is-busy' : 'infographic-card'}>
            <div className="info-header">
              <div>
                <div className="info-kicker">Generated Visual Brief</div>
                <div className="info-title">RFP Compliance Snapshot</div>
              </div>
              <span className="ui-chip ui-chip-active">{busy ? 'Generating…' : 'PNG · Saved'}</span>
            </div>
            <div className="info-stats">
              <div className="info-stat">
                <div className="val">SAML 2.0</div>
                <div className="lbl">SSO Auth</div>
              </div>
              <div className="info-stat">
                <div className="val">3 Zones</div>
                <div className="lbl">Isolation</div>
              </div>
              <div className="info-stat">
                <div className="val">48 hrs</div>
                <div className="lbl">Audit Export</div>
              </div>
            </div>
            <div className="info-flow">
              <div className="info-row">
                <span className="info-dot"></span>
                <span>
                  <b>Check 1:</b> Confirm tenant isolation boundary with security team
                </span>
              </div>
              <div className="info-row">
                <span className="info-dot"></span>
                <span>
                  <b>Check 2:</b> Attach standard 99.95% SLA appendix to proposal
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {interactive && (
        <div className="demo-controls">
          <span>Preview a selection as an infographic</span>
          <button
            type="button"
            disabled={busy}
            className="replay-btn"
            onClick={() => {
              setBusy(true)
              setTimeout(() => setBusy(false), 950)
            }}
          >
            {busy ? 'Generating…' : '▶ Replay demo'}
          </button>
        </div>
      )}
    </>
  )
}
export function SaveDemo() {
  const [saved, setSaved] = useState(false)
  return (
    <>
      <button type="button" className="action-btn-mock" onClick={() => setSaved(!saved)}>
        {saved ? '✓ Saved · Reset' : 'Save as Doc'}
      </button>
      {saved && <span role="status">Saved to workspace</span>}
    </>
  )
}
