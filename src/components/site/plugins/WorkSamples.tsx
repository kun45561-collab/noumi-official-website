'use client'

import dynamic from 'next/dynamic'
import './WorkSamples.css'

// Each tool has its own interaction. Load only the example for this detail page.
export const workSamples = {
  'google-drive': dynamic(() => import('./DriveReview').then((m) => m.DriveReview)),
  salesforce: dynamic(() => import('./Opportunity').then((m) => m.Opportunity)),
  'miro-mcp': dynamic(() => import('./MiroBoard').then((m) => m.MiroBoard)),
  gmail: dynamic(() => import('./PilotReply').then((m) => m.PilotReply)),
  notion: dynamic(() => import('./PolicyTest').then((m) => m.PolicyTest)),
  'docusign-mcp': dynamic(() => import('./BidSignatures').then((m) => m.BidSignatures)),
  'atlassian-rovo': dynamic(() => import('./ScopeChange').then((m) => m.ScopeChange)),
}
