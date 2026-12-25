type Guide = {
  lead: string
  start?: string
  next: [string, string][]
  mcp: string[]
  skills: string[]
}

const discovery = [
  'customer-background-research',
  'customer-visit-prep',
  'customer-requirements-analysis',
]
const proposal = ['customer-solution-word', 'customer-solution-ppt', 'audience-first-deliverables']
const pricing = ['cost-benefit-analysis', 'customer-solution-word', 'template-based-docx-xlsx']
const delivery = [
  'define-solution-and-scope-brd',
  'prioritization-frameworks',
  'data-report-studio',
]
const requirements = [
  'customer-requirements-analysis',
  'map-business-process',
  'write-and-update-requirements-frd',
]
const research = ['conduct-business-research', 'customer-background-research', 'data-report-studio']

// Related tools offer a specific next step. The text describes the destination,
// without suggesting that looking at an example changes a connected account.
export const walkthroughs: Record<string, Guide> = {
  linkedin: {
    lead: 'Ask Noumi to turn a LinkedIn update into questions for your next client call.',
    next: [
      ['salesforce', 'Check the account history before the call.'],
      ['gmail', 'Draft an introduction to the new contact.'],
      ['outlook-calendar', 'Find time for a discovery call.'],
    ],
    skills: discovery,
    mcp: ['HubSpot', 'RSS Reader', 'Calendly'],
  },
  salesforce: {
    lead: 'Check deal dates, demo priorities and quote details in Salesforce from Noumi.',
    next: [
      ['outlook-calendar', 'Check who can join the demo.'],
      ['onedrive', 'Verify prices against the rate sheet.'],
      ['gmail', 'Draft a follow-up for the buyer.'],
    ],
    skills: discovery,
    mcp: ['Calendly', 'Docusign', 'Box'],
  },
  gmail: {
    lead: 'Ask Noumi to check what a client requested in Gmail and draft a reply you can review.',
    next: [
      ['google-drive', 'Find the attachment the client needs.'],
      ['salesforce', 'Check the terms agreed on the deal.'],
      ['slack', 'Find the team’s answer before you reply.'],
    ],
    skills: proposal,
    mcp: ['Box', 'Calendly', 'Docusign'],
  },
  notion: {
    lead: 'Ask Noumi to compare Notion specs with meeting notes and flag decisions that still need a sign-off.',
    next: [
      ['slack', 'Trace a change back to its discussion.'],
      ['basecamp', 'Check who owns the next task.'],
      ['google-drive', 'Compare the decision with the signed scope.'],
    ],
    skills: requirements,
    mcp: ['Linear', 'Miro', 'Atlassian Rovo'],
  },
  'outlook-calendar': {
    lead: 'Find time for a demo or workshop in Outlook Calendar and catch scheduling conflicts in Noumi.',
    next: [
      ['microsoft-teams', 'Find the questions for the workshop.'],
      ['outlook-mail', 'Draft the invitation with the agreed time.'],
      ['onedrive', 'Collect the pre-read for attendees.'],
    ],
    skills: discovery,
    mcp: ['Calendly', 'Asana', 'Miro'],
  },
  slack: {
    lead: 'Ask Noumi who agreed to what in Slack and turn the thread into a team update.',
    next: [
      ['notion', 'Check the decision against the spec.'],
      ['basecamp', 'Look up owners and deadlines.'],
      ['gmail', 'Draft a client update from the discussion.'],
    ],
    skills: delivery,
    mcp: ['GitHub', 'Linear', 'Asana'],
  },
  'microsoft-teams': {
    lead: 'Use Noumi to find release decisions in Teams and prepare a handoff with owners and deadlines.',
    next: [
      ['onedrive', 'Check the latest cutover plan.'],
      ['outlook-calendar', 'Find a handoff slot for both teams.'],
      ['outlook-mail', 'Draft the client status email.'],
    ],
    skills: delivery,
    mcp: ['Atlassian Rovo', 'GitHub', 'Asana'],
  },
  basecamp: {
    lead: 'Ask Noumi to check Basecamp deadlines and show which tasks still need an owner.',
    next: [
      ['slack', 'Find out what is holding up the work.'],
      ['notion', 'Review the scope for the next milestone.'],
      ['gmail', 'Draft a progress report for the client.'],
    ],
    skills: delivery,
    mcp: ['Linear', 'Miro', 'Calendly'],
  },
  dropbox: {
    lead: 'Have Noumi check a bid folder in Dropbox for missing signatures, price changes and outdated files.',
    next: [
      ['onedrive', 'Recalculate the total from the price list.'],
      ['salesforce', 'Check the latest deal amount.'],
      ['outlook-mail', 'Draft a request for the missing signature.'],
    ],
    skills: pricing,
    mcp: ['Docusign', 'Box', 'Asana'],
  },
  onedrive: {
    lead: 'Ask Noumi to recalculate a quote, review contract changes or combine reports stored in OneDrive.',
    next: [
      ['salesforce', 'Compare the quote with the deal record.'],
      ['canva', 'Turn the revised figures into a client deck.'],
      ['outlook-mail', 'Draft a note explaining the price change.'],
    ],
    skills: pricing,
    mcp: ['Docusign', 'Box', 'Asana'],
  },
  'outlook-mail': {
    lead: 'Ask Noumi to trace approvals and changes in Outlook Mail before drafting a reply.',
    next: [
      ['onedrive', 'Check the version the client approved.'],
      ['microsoft-teams', 'Confirm the delivery team’s decision.'],
      ['outlook-calendar', 'Check the review deadline.'],
    ],
    skills: pricing,
    mcp: ['Docusign', 'Box', 'Calendly'],
  },
  calendly: {
    start:
      'Give Noumi the event name, time zone and date range. Check the proposed slot with your hosts before sending an invite.',
    lead: 'Ask Noumi to find an open Calendly slot and turn booking answers into a demo plan.',
    next: [
      ['outlook-calendar', 'Check for conflicts with internal meetings.'],
      ['salesforce', 'Find the buyer’s demo priorities.'],
      ['gmail', 'Draft a confirmation for the attendee.'],
    ],
    skills: discovery,
    mcp: [],
  },
  'atlassian-rovo': {
    lead: 'Ask Noumi to trace a Confluence decision to the Jira work, cost and tests it affects.',
    next: [
      ['notion', 'Compare the agreed scope with the spec.'],
      ['slack', 'Check the latest answer from engineering.'],
      ['onedrive', 'Reprice the change in the estimate.'],
    ],
    skills: requirements,
    mcp: [],
  },
  'box-mcp': {
    lead: 'Find approved evidence in Box and ask Noumi to check dates and cite the right policy in a bid.',
    next: [
      ['google-drive', 'Check the buyer’s evidence requirements.'],
      ['dropbox', 'Review the final submission folder.'],
      ['outlook-mail', 'Request an updated certificate.'],
    ],
    skills: proposal,
    mcp: [],
  },
  'asana-mcp': {
    lead: 'Ask Noumi which Asana tasks put a milestone at risk and who can unblock them.',
    next: [
      ['slack', 'Check for a reply from the task owner.'],
      ['outlook-calendar', 'Find time for a delivery review.'],
      ['gmail', 'Draft a client update with the new date.'],
    ],
    skills: delivery,
    mcp: [],
  },
  'miro-mcp': {
    lead: 'Have Noumi turn a Miro workshop board into process steps and requirements you can review.',
    next: [
      ['notion', 'Match the board to the current spec.'],
      ['microsoft-teams', 'Check what the workshop group agreed.'],
      ['canva', 'Prepare a visual walkthrough for the client.'],
    ],
    skills: requirements,
    mcp: [],
  },
  'docusign-mcp': {
    lead: 'Ask Noumi who needs to sign next in Docusign and what is delaying the handoff.',
    next: [
      ['outlook-mail', 'Draft a reminder to the next signer.'],
      ['salesforce', 'Check the deal’s closing date.'],
      ['dropbox', 'Verify the signed files in the bid folder.'],
    ],
    skills: ['template-based-docx-xlsx', 'customer-solution-word', 'map-business-process'],
    mcp: [],
  },
  'hubspot-mcp': {
    lead: 'Ask Noumi to check HubSpot records for decision makers, pilot requirements and target dates.',
    next: [
      ['linkedin', 'Check the sponsor’s current role.'],
      ['gmail', 'Find the client’s latest requirements.'],
      ['canva', 'Prepare the pilot proposal.'],
    ],
    skills: discovery,
    mcp: [],
  },
  linear: {
    start:
      'Name the team, cycle or issue ID. Ask Noumi which open issues could move the release date.',
    lead: 'Ask Noumi to check open Linear issues and work out how a delay changes the launch date.',
    next: [
      ['notion', 'Check which features the pilot needs.'],
      ['slack', 'Trace the delay to the release discussion.'],
      ['basecamp', 'Compare the new date with the client plan.'],
    ],
    skills: delivery,
    mcp: [],
  },
  github: {
    start:
      'Specify the repository and version. Ask Noumi to check the release notes and linked issues for the feature you need.',
    lead: 'Ask Noumi to verify a feature or fix against GitHub releases before you promise it to a client.',
    next: [
      ['google-drive', 'Find the feature in the buyer’s RFP.'],
      ['notion', 'Check the acceptance criteria.'],
      ['slack', 'Find the engineering team’s latest answer.'],
    ],
    skills: requirements,
    mcp: [],
  },
  firecrawl: {
    start: 'Share the public pricing or documentation URL and tell Noumi which limits to compare.',
    lead: 'Have Noumi use Firecrawl to compare published plan limits and price a rollout.',
    next: [
      ['google-drive', 'Verify the volumes in the client brief.'],
      ['onedrive', 'Check the estimate against the budget.'],
      ['canva', 'Present the plan comparison to the buyer.'],
    ],
    skills: pricing,
    mcp: [],
  },
  qcc: {
    start:
      'Give Noumi the registered company name or registration number and the details you want to check.',
    lead: 'Ask Noumi to match a bidder’s name, address and ownership to QCC registration records.',
    next: [
      ['dropbox', 'Verify the name on the bid forms.'],
      ['salesforce', 'Check the company on the account.'],
      ['outlook-mail', 'Draft a request for corrected details.'],
    ],
    skills: research,
    mcp: [],
  },
  'rss-reader': {
    start:
      'Share a feed URL or name a feed you follow. Specify the company, topic and date range to cover.',
    lead: 'Ask Noumi to scan your RSS feeds for client announcements and deadlines that affect a deal.',
    next: [
      ['linkedin', 'Find the person leading the expansion.'],
      ['salesforce', 'Check which opportunities are affected.'],
      ['gmail', 'Draft a note about the announcement.'],
    ],
    skills: research,
    mcp: [],
  },
  'twitter-x': {
    start:
      'Give Noumi a public account or post and a date range. Ask which updates affect your client.',
    lead: 'Ask Noumi to check launch announcements and group feedback from posts on X.',
    next: [
      ['notion', 'Verify availability against the release plan.'],
      ['slack', 'Find the team’s response to feedback.'],
      ['canva', 'Summarize feedback for the product review.'],
    ],
    skills: research,
    mcp: [],
  },
  arxiv: {
    start: 'Give Noumi the paper title or arXiv ID and the claim you want to verify.',
    lead: 'Have Noumi check what an arXiv paper actually tested before you cite it in a proposal.',
    next: [
      ['google-drive', 'Find the claim in the proposal.'],
      ['notion', 'Review the evaluation criteria.'],
      ['canva', 'Prepare a slide with the verified figures.'],
    ],
    skills: ['conduct-business-research', 'data-report-studio', 'customer-solution-word'],
    mcp: [],
  },
  'google-drive': {
    lead: 'Find and compare files in Google Drive without leaving Noumi.',
    next: [
      ['notion', 'Check the agreed terms in your project notes.'],
      ['gmail', 'Draft a reply to clarify the payment terms.'],
      ['canva', 'Turn the revised proposal into a client brief.'],
    ],
    mcp: ['Box', 'Miro', 'Docusign'],
    skills: [
      'customer-requirements-analysis',
      'customer-solution-word',
      'define-solution-and-scope-brd',
    ],
  },
  canva: {
    lead: 'Create Canva presentations, check figures and export selected slides from Noumi.',
    next: [
      ['onedrive', 'Check the figures against your budget sheet.'],
      ['google-drive', 'Find the original quote in the project folder.'],
      ['gmail', 'Draft a client email with the key figures.'],
    ],
    mcp: ['Miro', 'Asana', 'Box'],
    skills: ['customer-solution-ppt', 'cost-benefit-analysis', 'audience-first-deliverables'],
  },
}
