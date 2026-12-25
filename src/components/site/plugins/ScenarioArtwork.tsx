import { useState, type ReactNode } from 'react'
import { PluginBrandLogo, CopyIcon, CheckIcon } from './PluginIcons'
import { catalogArtwork } from './CatalogScenarioArt'
import { copyPluginText } from './copyPluginText'
import type examples from '@/lib/site/plugins-scenarios.json'

export type Comparison = typeof examples.dropbox
export type SceneProps = { slug: string; scene: Comparison; name: string }
export type WorkSample = {
  context: string
  source: ReactNode
  result: ReactNode
  action: { file: string; label: string } | { text: string; label: string }
}

function fileRow(ext: string, name: string, info: string, at?: number) {
  return (
    <div className="pw-file">
      {at && <span className="pw-select" data-effect="focus" data-at={at} />}
      <i className={'pw-type pw-' + ext}>{ext}</i>
      <span>{name}</span>
      <small>{info}</small>
    </div>
  )
}

function files(bid: boolean): WorkSample {
  return {
    context: bid ? 'All files' : 'Helios RFP',
    source: (
      <div className="pw-files">
        <div className="pw-location">
          <span>{bid ? 'Northstar' : 'My Drive'}</span>
          <svg viewBox="0 0 16 16" aria-hidden="true">
            <path d="m6 3 5 5-5 5" />
          </svg>
          <b>{bid ? 'Bid submission' : 'Helios RFP'}</b>
          {bid ? (
            <div className="pw-team" aria-label="Shared with two people">
              <i>AM</i>
              <i>JL</i>
            </div>
          ) : (
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M4 6h16M4 12h16M4 18h16M2 6h.1M2 12h.1M2 18h.1" />
            </svg>
          )}
        </div>
        <div className="pw-columns">
          <span>Name ↑</span>
          <span>{bid ? 'Modified' : 'Owner'}</span>
        </div>
        {bid ? (
          <>
            {fileRow('pdf', 'Instructions.pdf', 'Oct 5', 300)}
            {fileRow('pdf', 'Pricing.pdf', 'Oct 7', 1280)}
            {fileRow('doc', 'References.docx', 'Oct 6')}
          </>
        ) : (
          <>
            {fileRow('pdf', 'RFP.pdf', 'Anita', 280)}
            {fileRow('doc', 'Product guide', 'me', 1260)}
            {fileRow('xls', 'Pricing sheet', 'me')}
          </>
        )}
        {bid ? (
          <div className="pw-extract">
            <small>Instructions.pdf · §7</small>Attach a{' '}
            <mark data-at="690" data-effect="read">
              signed pricing schedule
            </mark>
            .
          </div>
        ) : (
          <div className="pw-citations">
            <div>
              RFP §6.2{' '}
              <mark data-at="540" data-effect="read">
                12 months
              </mark>
            </div>
            <div>
              Guide §3{' '}
              <mark data-at="1550" data-effect="read">
                90 days
              </mark>
            </div>
          </div>
        )}
      </div>
    ),
    result: bid ? (
      <div className="pw-sign">
        <h4>Pricing.pdf</h4>
        <div className="pw-print">
          <span>Northstar</span>
          <span>Schedule A</span>
        </div>
        <div className="pw-price">
          <span>Annual license</span>
          <b>$24,000</b>
        </div>
        <div className="pw-line">
          <span>Authorized signature</span>
          <svg viewBox="0 0 280 64" aria-hidden="true">
            <path
              pathLength="1"
              data-at="2200"
              data-effect="trace"
              d="M235 10C201 2 35 -1 10 24C-14 55 113 60 190 55C309 46 296 5 182 7"
            />
          </svg>
        </div>
        <strong data-at="3100">Signature missing</strong>
      </div>
    ) : (
      <div className="pw-retention">
        <h4>Audit log retention</h4>
        <div className="pw-measure">
          RFP §6.2{' '}
          <b data-effect="extract" data-at="1110">
            12 months
          </b>
        </div>
        <div className="pw-ruler">
          <i data-at="1300" data-effect="grow" />
        </div>
        <div className="pw-measure">
          Product guide{' '}
          <b data-at="2100" data-effect="extract">
            90 days
          </b>
        </div>
        <div className="pw-ruler">
          <i data-at="2200" data-effect="grow" />
        </div>
        <strong data-at="3210">About 9 months short</strong>
      </div>
    ),
    action: bid
      ? { file: 'Northstar-pricing-review.pdf', label: 'Open marked PDF' }
      : { file: 'Helios-compliance.pdf', label: 'Open compliance review' },
  }
}

const week = ['Wed 7', 'Thu 8', 'Fri 9', 'Mon 12']
function plan({ slug, scene }: SceneProps): WorkSample {
  const [first, test] = scene.rows
  const launch = scene.outcome
  const linear = slug === 'linear'
  return {
    context: linear ? 'Engineering / Pilot rollout' : scene.source,
    source:
      slug === 'microsoft-teams' ? (
        <div className="pw-record pw-teams">
          <div className="pw-views">
            <b>Posts</b>
            <span>Files</span>
            <span>Notes</span>
          </div>
          <div className="pw-sender">
            <i>RS</i>
            <div>
              <b>Ravi Shah</b>
              <small>Wednesday · 4:23 PM</small>
            </div>
          </div>
          <p>
            Backup complete. The restore test moved to{' '}
            <mark data-at="480" data-effect="read">
              Friday, Oct 9
            </mark>
            . Please hold tomorrow’s cutover.
          </p>
        </div>
      ) : (
        <div className="pw-issues">
          {linear ? (
            <div className="pw-views">
              <b>Issues</b>
              <span>Overview</span>
              <span>Updates</span>
            </div>
          ) : (
            <h4>{slug === 'basecamp' ? 'To-dos · Website release' : scene.title}</h4>
          )}
          {linear && (
            <div className="pw-group">
              ⌄ &nbsp; Pilot rollout &nbsp; <span>3</span>
            </div>
          )}
          {[
            [first, 'Oct 7'],
            [test, 'Oct 9'],
            [launch, 'Oct 8'],
          ].map(([title, date], i) => (
            <div className="pw-ticket" data-state={['done', 'testing', 'pending'][i]} key={title}>
              {i === 1 && <span data-effect="focus" data-at="310" className="pw-select" />}
              <i>{i === 0 ? '✓' : ''}</i>
              {linear && <small>ENG-{142 + i}</small>}
              <span>{title}</span>
              {i === 1 ? (
                <mark data-at="640" data-effect="read">
                  {date}
                </mark>
              ) : (
                <small>{date}</small>
              )}
              {linear && (
                <span className="pw-owner" aria-hidden="true">
                  {['JL', 'RS', 'JL'][i]}
                </span>
              )}
            </div>
          ))}
          <div className="pw-blocker">
            <span>↳</span>{' '}
            {linear
              ? 'ENG-144 blocked by ENG-143'
              : launch + ' is blocked by ' + test.toLowerCase()}
          </div>
        </div>
      ),
    result: (
      <div className="pw-plan">
        <h4>{launch} date</h4>
        <div className="pw-dates">
          <s data-at="2210" data-effect="strike">
            Oct 8
          </s>
          <span data-at="2730">→</span>
          <strong data-at="3000">Oct 12</strong>
        </div>
        <div className="pw-timeline">
          {week.map((d) => (
            <span key={d}>{d}</span>
          ))}
          <div className="pw-test" data-at="1400" data-effect="extract">
            {test}
          </div>
          <div className="pw-launch" data-at="2070" data-effect="shift">
            {launch}
          </div>
        </div>
        <div data-at="3350">
          {linear
            ? 'Launch on the first workday after the rollback test.'
            : slug === 'microsoft-teams'
              ? 'Start cutover on the first workday after the restore test.'
              : 'Publish on the first workday after legal review.'}
        </div>
      </div>
    ),
    action: linear
      ? { file: 'Northstar-rollout.pdf', label: 'Open revised plan' }
      : {
          text:
            launch +
            ' is proposed for Monday, Oct 12, the first working day after the ' +
            test.toLowerCase() +
            ' on Friday, Oct 9.',
          label: 'Copy plan',
        },
  }
}

function calendar(demo: boolean): WorkSample {
  const subject = demo ? 'Product demo' : 'Pricing review'
  const time = demo ? '3:00 – 3:45 PM' : '10:15 – 10:45 AM'
  const question = demo
    ? 'Could we meet for the demo on Thursday?'
    : 'Does Thursday morning work for the pricing review?'
  const times = ['9:15', '9:45', '10:15', '10:45', '11:15']
  return {
    context: demo ? 'Product demo' : 'My calendar',
    source: demo ? (
      <div className="pw-booking">
        <div className="pw-meet">
          <b>45 min</b> · Web conference · Pacific time
        </div>
        <div className="pw-book-date">Select a date &amp; time</div>
        <div className="pw-month">
          <div>
            <b>October 2026</b>
            <div className="pw-days">
              {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, i) => (
                <small key={i}>{d}</small>
              ))}
              {Array.from({ length: 31 }, (_, i) => (
                <span
                  key={i}
                  className={
                    i === 21 ? 'pw-today' : i >= 18 && (i + 3) % 7 < 5 ? 'pw-available' : ''
                  }
                >
                  {i + 1}
                </span>
              ))}
            </div>
          </div>
          <div className="pw-times">
            <b>Thu, Oct 22</b>
            {['1:00 PM', '3:00 PM', '4:00 PM'].map((hour, i) => (
              <div key={hour}>
                {i === 1 && (
                  <i aria-hidden="true" data-at="940" data-effect="focus">
                    {hour}
                  </i>
                )}
                <span>{hour}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="pw-busy-note">
          <svg aria-hidden="true" viewBox="0 0 24 24">
            <rect x="3" y="5" width="18" height="16" rx="2" />
            <path d="M3 10H21M7 3V7M17 3V7" />
          </svg>
          Team meeting <b>2:00 – 3:00 PM</b>
        </div>
      </div>
    ) : (
      <div className="pw-agenda">
        <h4>October 2026</h4>
        <div className="pw-week">
          {['Mon', 'Tue', 'Wed', 'Thu', 'Fri'].map((d, i) => (
            <span key={d}>
              {d}
              <b>{19 + i}</b>
            </span>
          ))}
        </div>
        <div className="pw-slots">
          {times.map((t, i) => (
            <span key={t} style={{ gridRow: i + 1 }}>
              {t}
            </span>
          ))}
          <div className="pw-busy">Team review</div>
          <div data-at="660" data-effect="focus" className="pw-free">
            {time}
          </div>
        </div>
      </div>
    ),
    result: (
      <div className="pw-email">
        <div>
          To <b>Maya Chen</b>
        </div>
        <h4>{subject} · Oct 22</h4>
        <p data-at="840">{question}</p>
        <div className="pw-date-slip" data-effect="extract" data-at="1740">
          <b>22</b>
          <span>
            {time}
            <small>{demo ? '45' : '30'} min · Pacific time</small>
          </span>
        </div>
        <p data-at="3010">I’ll send an invite if that works.</p>
      </div>
    ),
    action: {
      label: 'Copy draft',
      text:
        'Hi Maya,\n\n' +
        question +
        ' I’m free on October 22 from ' +
        time.replace(' – ', ' to ') +
        ' Pacific time. I’ll send an invite if that works.',
    },
  }
}

function getSample(props: SceneProps) {
  switch (props.scene.kind) {
    case 'bid':
      return files(true)
    case 'plan':
      return plan(props)
    case 'calendar':
      return calendar(props.slug === 'calendly')
    default:
      return props.slug === 'google-drive' ? files(false) : catalogArtwork(props)
  }
}

function ResultAction({ action }: { action: WorkSample['action'] }) {
  const [status, setStatus] = useState('')
  if ('file' in action) {
    return (
      <a
        className="pw-action"
        href={'/assets/plugins/examples/' + action.file}
        target="_blank"
        rel="noopener noreferrer"
      >
        <svg
          width="16"
          height="16"
          viewBox="0 0 20 20"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.65"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M10 4H3V17H16V10M11 3H17V9M17 3L8 12" />
        </svg>
        {action.label}
      </a>
    )
  }
  return (
    <button
      className="pw-action"
      type="button"
      onClick={async () => {
        setStatus((await copyPluginText(action.text, 'demo_output')) ? 'Copied' : 'Copy failed')
        window.setTimeout(() => setStatus(''), 2000)
      }}
    >
      {status === 'Copied' ? <CheckIcon /> : <CopyIcon />}
      <span aria-live="polite">{status || action.label}</span>
    </button>
  )
}

export function ScenarioArtwork(props: SceneProps) {
  const { slug, scene, name } = props
  const work = getSample(props)
  return (
    <div className={'pw-work pw-' + slug}>
      <div className="pw-source">
        <div className="pw-header">
          <PluginBrandLogo name={name} />
          <b>{slug === 'google-drive' ? 'Drive' : name}</b>
          <span>
            {slug === 'google-drive' && (
              <svg viewBox="0 0 20 20" aria-hidden="true">
                <circle cx="8" cy="8" r="5.5" />
                <path d="m12 12 5 5" />
              </svg>
            )}
            {work.context}
          </span>
        </div>
        {work.source}
      </div>
      <div className="pw-output">
        <div className="pw-byline">
          <img src="/noumi.svg" alt="" width="22" height="22" />
          Noumi <span>/</span>
          {scene.document}
        </div>
        <div className="pw-deliverable">{work.result}</div>
        <ResultAction action={work.action} />
      </div>
    </div>
  )
}
