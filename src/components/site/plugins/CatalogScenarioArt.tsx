import type { SceneProps, WorkSample } from './ScenarioArtwork'

function read(value: string, at = 420) {
  return (
    <mark data-effect="read" data-at={at}>
      {value}
    </mark>
  )
}

function deal({ slug }: SceneProps): WorkSample {
  const sf = slug === 'salesforce'
  const company = sf ? 'Northstar' : 'AsterVale'
  const stage = sf ? 'Technical evaluation' : 'Discovery'
  const action = sf
    ? 'Show the buyer a live SSO sign-in.'
    : 'Who will approve the technical design?'
  return {
    context: sf ? 'Sales' : 'Deals',
    source: (
      <div className="pw-record">
        {sf && (
          <div className="pw-salesnav">
            <span>Accounts</span>
            <b>Opportunities</b>
            <span>Contacts</span>
          </div>
        )}
        <div className="pw-deal-title">
          {sf && (
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M7 4H17V9C17 16 7 16 7 9ZM7 6H4Q4 12 8 12M17 6H20Q20 12 16 12M12 14V19M8 19H16" />
            </svg>
          )}
          <div>
            <small>{sf ? 'Opportunity' : 'Deal'}</small>
            <h4>{company} pilot</h4>
          </div>
        </div>
        {sf && (
          <div className="pw-fields">
            <span>
              Account<b>{company}</b>
            </span>
            <span>
              Close date<b>10/30/2026</b>
            </span>
            <span>
              Owner<b>Alex Morgan</b>
            </span>
          </div>
        )}
        <div className="pw-path">
          <span>✓</span>
          <b>{stage}</b>
          <span />
          <span />
        </div>
        <small>{sf ? 'Latest activity · Maya Chen' : 'Associated contacts'}</small>
        {sf ? (
          <p>Can we see a {read('live SSO demo')} on our next call?</p>
        ) : (
          <div className="pw-kv">
            <div>
              Business lead <b>Maya Chen</b>
            </div>
            <div>Technical lead {read('Unassigned')}</div>
          </div>
        )}
      </div>
    ),
    result: (
      <div className="pw-brief">
        <h4>
          {company} · {stage}
        </h4>
        <small data-at="1130">{sf ? 'First on the agenda' : 'Open question'}</small>
        <strong data-at="1680">{action}</strong>
        <p data-at="2800">
          {sf
            ? 'Prepare a test account before the call.'
            : 'Ask Maya to include them in the next review.'}
        </p>
      </div>
    ),
    action: {
      label: 'Copy brief',
      text:
        company +
        ' · ' +
        stage +
        '\n' +
        action +
        ' ' +
        (sf
          ? 'Prepare a test account before the call.'
          : 'Ask Maya to include them in the next review.'),
    },
  }
}

function tasks(): WorkSample {
  const text =
    'Priya needs to deliver test data by Wednesday so acceptance testing can start on Thursday.'
  return {
    context: 'Pilot rollout',
    source: (
      <div className="pw-tasks">
        <div className="pw-views">
          <span>Overview</span>
          <b>List</b>
          <span>Board</span>
          <span>Timeline</span>
        </div>
        <div>
          <span>Task name</span>
          <span>Assignee</span>
          <span>Due date</span>
        </div>
        <b>⌄ Acceptance testing</b>
        {['Set up sandbox', 'Send test data', 'Run tests'].map((t, i) => (
          <div key={t}>
            <span>
              <i>{i === 0 ? '✓' : ''}</i>
              {t}
            </span>
            <span>
              <i className="pw-avatar">{i === 1 ? 'PK' : 'AM'}</i>
              {i === 1 ? (
                <mark data-at="570" data-effect="read">
                  Priya
                </mark>
              ) : (
                'Alex'
              )}
            </span>
            <span className={i === 1 ? 'pw-due' : ''}>{['Tue', 'Wed', 'Thu'][i]}</span>
          </div>
        ))}
      </div>
    ),
    result: (
      <div className="pw-brief">
        <h4>Thursday’s test is at risk</h4>
        <p data-at="950">The sandbox is ready. Test data is still missing.</p>
        <div className="pw-assignment">
          <b data-at="1560" data-effect="extract">
            Priya
          </b>
          <span data-at="2300">Send test data</span>
          <strong data-at="2860">Wed</strong>
        </div>
      </div>
    ),
    action: { label: 'Copy update', text },
  }
}

function inbox(gmail: boolean) {
  return (
    <div className="pw-record pw-inbox">
      <h4>{gmail ? 'Incident notification' : 'Re: Pilot licenses'}</h4>
      <div className="pw-sender">
        <i>MC</i>
        <div>
          <b>Maya Chen</b>
          <small>to me</small>
        </div>
        <small>10:32 AM</small>
      </div>
      <p>
        {gmail ? (
          <>
            We can wait 48 hours for the formal notice. Can you send an initial alert{' '}
            {read('within 24 hours')}?
          </>
        ) : (
          <>Can you update the quote from 60 to {read('80 seats')} for the pilot?</>
        )}
      </p>
      <div className="pw-attachment">
        <i className="pw-type pw-pdf">PDF</i>
        {gmail ? 'Service agreement.pdf' : 'Quote v2.pdf'}
      </div>
    </div>
  )
}
function channel() {
  return (
    <div className="pw-record pw-channel">
      <div className="pw-views">
        <b>Messages</b>
        <span>Files</span>
        <span>Canvas</span>
      </div>
      <div className="pw-sender">
        <i>AM</i>
        <div>
          <b>Alex Morgan</b> <small>10:14 AM</small>
          <p>IT activated {read('20 accounts')} this morning.</p>
        </div>
      </div>
      <div className="pw-sender">
        <i>MC</i>
        <div>
          <b>Maya Chen</b> <small>10:32 AM</small>
          <p>We need {read('80 seats', 1040)} before Monday’s pilot.</p>
        </div>
      </div>
    </div>
  )
}

function quote({ slug, scene: s }: SceneProps): WorkSample {
  const capacity = slug === 'slack',
    sheet = slug === 'onedrive'
  return {
    context: capacity ? '#pilot-rollout' : sheet ? 'Pilot / Order form v3' : 'Inbox',
    source: sheet ? (
      <div className="pw-record">
        <h4>Order form v3.xlsx</h4>
        <div className="pw-sheet">
          <span>Plan</span>
          <span>Seats</span>
          <span>Rate</span>
          <b>Enterprise</b>
          <b>{read('80')}</b>
          <b>$25</b>
        </div>
      </div>
    ) : capacity ? (
      channel()
    ) : (
      inbox(false)
    ),
    result: (
      <div className="pw-quote">
        <h4>{s.title}</h4>
        <div className="pw-kv">
          <div>
            {capacity ? 'Accounts ready' : 'Previous quote'}
            <b>{capacity ? '20' : '60 × $25'}</b>
          </div>
          <div data-at="1470">
            {capacity ? 'Required' : 'Updated quote'}
            <b>{capacity ? '80' : '80 × $25'}</b>
          </div>
        </div>
        <strong data-at="2680">{s.outcome}</strong>
        {!capacity && <span data-at="3020"> / month</span>}
      </div>
    ),
    action: {
      label: capacity ? 'Copy request' : 'Copy quote',
      text: capacity
        ? 'Please add 60 accounts before Monday. We have 20 of the 80 seats needed.'
        : 'Revised monthly quote for 80 seats at $25 per seat is $2,000, up from $1,500 for 60 seats.',
    },
  }
}

const checks: Record<string, [string, string, string]> = {
  github: [
    'Issue #418 · Closed',
    'v2.6 · Beta access only',
    'Keep CSV export out of the standard feature list for this bid.',
  ],
  firecrawl: [
    'Pro · Manual exports',
    'Enterprise · Scheduled exports',
    'Choose Enterprise for scheduled reports.',
  ],
  qcc: [
    'Bid form · Shanghai',
    'Registry · Suzhou',
    'Confirm the registered office before submitting the bid.',
  ],
  arxiv: [
    'Study · English only',
    'Pilot · French and German',
    'Test French and German before expanding the pilot.',
  ],
  whatsapp: [
    'Client · Seven days a week',
    'Contract · Monday to Friday',
    'Get approval for weekend coverage before committing.',
  ],
  discord: [
    'PDF · Generally available',
    'CSV · Beta access',
    'Send the PDF to pilot users without beta access.',
  ],
  'atlassian-rovo': [
    'Confluence · SSO approved',
    'SEC-102 · Certificate rotation unassigned',
    'Confirm who will rotate the certificate before enabling SSO.',
  ],
  'box-mcp': [
    'RFP §4.3 · Retention evidence',
    'Retention policy.pdf · §2',
    'Cite the 12-month retention period in the approved policy.',
  ],
  'docusign-mcp': [
    'Commercial lead · Signed',
    'Finance · Pending',
    'Hold the bid until Finance signs the pricing schedule.',
  ],
  'miro-mcp': [
    'Refunds over £500 need approval',
    'Who signs off on exceptions?',
    'Before sign-off, name the person who can approve an exception.',
  ],
}
function recordSource(slug: string, title: string, first: string, second: string) {
  switch (slug) {
    case 'github':
      return (
        <div className="pw-record">
          <div className="pw-views">
            <span>Code</span>
            <b>Issues</b>
            <span>Pull requests</span>
          </div>
          <h4>
            Export to CSV <span>#418</span>
          </h4>
          <div className="pw-git-state">✓ Closed</div>
          <p>
            Released in <b>v2.6</b> for {read('beta customers only')}.
          </p>
        </div>
      )
    case 'atlassian-rovo':
      return (
        <div className="pw-record pw-search">
          <div className="pw-query">
            <svg aria-hidden="true" viewBox="0 0 20 20">
              <circle cx="8" cy="8" r="5.5" />
              <path d="m12 12 5 5" />
            </svg>
            SSO rollout
          </div>
          <div className="pw-views">
            <b>All</b>
            <span>Confluence</span>
            <span>Jira</span>
          </div>
          <div className="pw-hit">
            <i aria-hidden="true">
              <svg viewBox="0 0 20 20">
                <path d="M4 2H12L16 6V18H4ZM7 9H13M7 13H13" />
              </svg>
            </i>
            <div>
              <small>Confluence / Delivery</small>
              <b>Rollout scope</b>
              {read('Include SSO')} in release one.
            </div>
          </div>
          <div className="pw-hit">
            <i aria-hidden="true">✓</i>
            <div>
              <small>Jira / SEC-102</small>
              <b>Rotate the SSO certificate</b>
              Assignee &nbsp; {read('Unassigned', 1230)}
            </div>
          </div>
        </div>
      )
    case 'firecrawl':
      return (
        <div className="pw-record pw-crawl">
          <div className="pw-views">
            <span>Search</span>
            <b>Scrape</b>
            <span>Map</span>
            <span>Crawl</span>
          </div>
          <div className="pw-url">https://vendor.example/pricing</div>
          <div className="pw-status">
            <b>Markdown</b>
            <span>200 OK</span>
          </div>
          <div className="pw-code">
            <div>
              <small>1</small>## Export options
            </div>
            <div>
              <small>2</small>Pro · {read('Manual')}
            </div>
            <div>
              <small>3</small>Enterprise · {read('Scheduled', 1100)}
            </div>
          </div>
        </div>
      )
    case 'qcc':
      return (
        <div className="pw-record pw-registry">
          <div className="pw-sender">
            <i>NS</i>
            <div>
              <b>Northstar Supply</b>
              <small>Company profile</small>
            </div>
          </div>
          <div className="pw-views">
            <b>Registration</b>
            <span>Shareholders</span>
          </div>
          <div className="pw-kv">
            <div>
              Company status<b>Active</b>
            </div>
            <div>Registered office {read('Suzhou')}</div>
          </div>
        </div>
      )
    case 'docusign-mcp':
      return (
        <div className="pw-record">
          <small>Agreements &nbsp; / &nbsp; Sent</small>
          <h4>Pricing schedule</h4>
          <div className="pw-signers">
            <div>
              <i>✓</i>
              <span>Commercial lead</span>
              <b>Signed</b>
            </div>
            <div>
              <i>2</i>
              <span>Finance</span>
              {read('Pending', 800)}
            </div>
          </div>
        </div>
      )
    case 'box-mcp':
      return (
        <div className="pw-preview">
          <div className="pw-filename">
            <i className="pw-type pw-pdf">PDF</i>Retention policy.pdf <small>v3</small>
          </div>
          <div className="pw-viewer">
            <div className="pw-policy">
              <small>Information governance</small>
              <h4>2. Data retention</h4>
              <p>Audit records are kept for {read('twelve months')} from the date of each event.</p>
            </div>
            <div className="pw-page-count">
              <span>Page 2 of 5</span>
              <span>100%</span>
            </div>
          </div>
        </div>
      )
    case 'arxiv':
      return (
        <div className="pw-record pw-literature">
          <small>Computer Science &gt; Computation and Language</small>
          <h4>Evaluating language coverage</h4>
          <b>Abstract</b>
          <p>The evaluation set contains {read('English transcripts only')}.</p>
        </div>
      )
    default:
      return (
        <div className="pw-record">
          <h4>{title}</h4>
          <div className="pw-checks">
            {[first, second].map((entry, i) => {
              const [topic, detail] = entry.split(' · ')
              return (
                <div key={entry}>
                  {detail && <span>{topic}</span>}
                  {read(detail || topic, i ? 1240 : 300)}
                </div>
              )
            })}
          </div>
        </div>
      )
  }
}

function review({ slug, scene: s }: SceneProps): WorkSample {
  const [first, second, recommendation] = checks[slug] || [...s.rows, s.outcome]
  const contexts: Record<string, string> = {
    'box-mcp': 'Approved evidence',
    github: 'workspace / exports',
    'atlassian-rovo': 'Search',
    firecrawl: 'Playground',
    qcc: 'Company search',
  }
  return {
    context: contexts[slug] || s.source.split(' / ').at(-1)!,
    source: recordSource(slug, s.title, first, second),
    result: (
      <div className="pw-brief">
        <h4>
          {slug === 'box-mcp'
            ? 'RFP §4.3 · Retention evidence'
            : slug === 'arxiv'
              ? 'French and German pilot'
              : s.title}
        </h4>
        {slug === 'qcc' && (
          <div className="pw-kv">
            <div>
              Bid form<b>Shanghai</b>
            </div>
            <div data-at="1120">
              Registry<b>Suzhou</b>
            </div>
          </div>
        )}
        <strong data-at="1900">{s.outcome}</strong>
        <p data-at="2760">{recommendation}</p>
      </div>
    ),
    action: {
      label: 'Copy finding',
      text: s.title + '\n' + s.outcome + '\n' + recommendation + '\n' + first + '\n' + second,
    },
  }
}

function PostFooter({ linkedIn }: { linkedIn: boolean }) {
  const reply = 'M4 3H20V16H12L6 21V16H4Z'
  const repost = 'M4 16V6H18L15 3M20 8V18H6L9 21'
  const actions = linkedIn
    ? [
        ['Like', 'M2 10H6V20H2ZM6 11L12 3Q16 3 13 10H21L19 20H6Z'],
        ['Comment', reply],
        ['Repost', repost],
      ]
    : [
        ['', reply],
        ['', repost],
        ['', 'M12 20C3 14 0 8 5 5Q9 2 12 7Q16 2 20 6C24 11 17 17 12 20Z'],
        ['', 'M5 3H19V21L12 16L5 21Z'],
      ]
  return (
    <div className="pw-engagement" aria-hidden="true">
      {actions.map(([label, d]) => (
        <span key={d}>
          <svg viewBox="0 0 24 24">
            <path d={d} />
          </svg>
          {label}
        </span>
      ))}
    </div>
  )
}

function edit({ slug, scene: s }: SceneProps): WorkSample {
  const notice = slug === 'gmail'
  const social = slug === 'linkedin' || slug === 'twitter-x'
  return {
    context: notice
      ? 'Inbox'
      : social
        ? slug === 'linkedin'
          ? 'Activity'
          : 'Northwind'
        : s.source.split(' / ')[0],
    source: notice ? (
      inbox(true)
    ) : social ? (
      <div className="pw-record pw-post">
        <div className="pw-views">
          {slug === 'linkedin' ? (
            <>
              <b>Posts</b>
              <span>Comments</span>
              <span>Articles</span>
            </>
          ) : (
            <>
              <b>Posts</b>
              <span>Replies</span>
              <span>Media</span>
            </>
          )}
        </div>
        <div className="pw-sender">
          <i>{slug === 'linkedin' ? 'LC' : 'NW'}</i>
          <div>
            <b>{slug === 'linkedin' ? 'Leila Chen' : 'Northwind'}</b>
            <small>{slug === 'linkedin' ? 'Head of Operations' : '@northwind'} · 2h</small>
          </div>
        </div>
        <p>
          {slug === 'linkedin' ? (
            <>We’re opening {read('two new offices in Europe')} this autumn.</>
          ) : (
            read(s.rows[0])
          )}
        </p>
        <PostFooter linkedIn={slug === 'linkedin'} />
      </div>
    ) : slug === 'notion' ? (
      <div className="pw-record pw-notes">
        <h4>Pilot kickoff</h4>
        <small>Meeting notes &nbsp; · &nbsp; October 9</small>
        <b>Decisions</b>
        <p>• &nbsp; {read('Start in London.')}</p>
        <p>• &nbsp; Revisit Dublin after the pilot.</p>
      </div>
    ) : (
      <div className="pw-record">
        <small>{s.source}</small>
        <h4>{s.title}</h4>
        <p>{read(s.rows[0])}</p>
      </div>
    ),
    result: (
      <div className="pw-brief">
        <h4>{s.title}</h4>
        <p>
          {notice ? (
            s.rows[1]
          ) : (
            <s data-at="1280" data-effect="strike">
              {s.rows[1]}
            </s>
          )}
        </p>
        <strong data-at="1780">{s.outcome}</strong>
      </div>
    ),
    action: { label: 'Copy revision', text: notice ? s.outcome + ' ' + s.rows[1] : s.outcome },
  }
}

export function catalogArtwork(props: SceneProps): WorkSample {
  switch (props.scene.kind) {
    case 'milestone':
      return tasks()
    case 'deal':
      return deal(props)
    case 'quote':
      return quote(props)
    case 'edit':
      return edit(props)
    default:
      return review(props)
  }
}
