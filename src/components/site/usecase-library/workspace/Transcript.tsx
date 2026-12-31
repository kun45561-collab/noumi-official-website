import { useMemo } from 'react'
import type { ReactNode } from 'react'
import Link from 'next/link'
import { libraryPath } from '@/lib/site/usecase-library-routes'
import { CaseArtifactRail } from './CaseArtifactRail'
import { FileIcon } from './FileIcon'
import type { WorkspaceStage } from './motion'
import type { WorkspaceExample } from './workspace-data'

function highlight(text: string, phrases: string[], render: (phrase: string) => ReactNode) {
  const matched = phrases
    .flatMap((phrase) => {
      const index = text.toLowerCase().indexOf(phrase.toLowerCase())
      return index < 0 ? [] : [{ index, length: phrase.length }]
    })
    .sort((left, right) => left.index - right.index)
  let cursor = 0
  return (
    <>
      {matched.map(({ index, length }) => {
        if (index < cursor) return null
        const before = text.slice(cursor, index)
        cursor = index + length
        return (
          <span key={index}>
            {before}
            {render(text.slice(index, cursor))}
          </span>
        )
      })}
      {text.slice(cursor)}
    </>
  )
}

function Memory({ memory }: { memory: NonNullable<WorkspaceExample['memory']> }) {
  return (
    <details className="case-workspace-memory" data-memory-mode={memory.mode}>
      <summary>
        <span className="case-workspace-memory-icon" aria-hidden="true">
          <svg viewBox="0 0 20 20" fill="none">
            <path
              d="M6.5 3.8h7A1.5 1.5 0 0 1 15 5.3v10.3a.55.55 0 0 1-.84.47L10 13.5l-4.16 2.57a.55.55 0 0 1-.84-.47V5.3a1.5 1.5 0 0 1 1.5-1.5Z"
              stroke="currentColor"
              strokeWidth="1.35"
            />
            <path
              className="case-workspace-memory-check"
              d="m8 8.9 1.35 1.4 2.5-2.7"
              stroke="currentColor"
              strokeWidth="1.35"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <rect
              className="case-workspace-memory-cue"
              x="8.35"
              y="7.25"
              width="3.3"
              height="3.3"
              rx="0.7"
              fill="currentColor"
            />
          </svg>
        </span>
        <strong>{memory.mode === 'recall' ? 'Memory recalled' : 'Memory saved'}</strong>
        <span className="case-workspace-memory-short" title={memory.short}>
          {memory.short}
        </span>
        <svg
          className="case-workspace-memory-chevron"
          viewBox="0 0 16 16"
          aria-hidden="true"
          fill="none"
        >
          <path
            d="m4.5 6.5 3.5 3.5 3.5-3.5"
            stroke="currentColor"
            strokeWidth="1.45"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </summary>
      <div className="case-workspace-memory-detail">
        <p>{memory.text}</p>
        <div className="case-workspace-memory-links">
          {memory.source && <Link href={libraryPath(memory.source)}>{memory.sourceLabel}</Link>}
          <a
            href={memory.image}
            target="_blank"
            rel="noreferrer"
            aria-label={'View Memory example. ' + memory.caption}
          >
            View example
          </a>
        </div>
      </div>
    </details>
  )
}

export function Transcript({
  example,
  stage,
}: {
  example: WorkspaceExample
  stage: WorkspaceStage
}) {
  const { attachments, connectors, inputs, memory, outputs, originals } = example
  const visibleFiles = useMemo(
    () =>
      stage === 'result' && (originals.length || example.supporting.length)
        ? [...outputs, ...originals, ...example.supporting]
        : outputs,
    [stage, outputs, originals, example.supporting],
  )
  const readingAttachments = stage === 'attachments'
  const findingSources = stage === 'search'
  const followUp = example.followUp
  const showDraft = !['message', 'thinking', 'attachments', 'search', 'memory'].includes(stage)
  const prompt = example.prompt.replace(/’\s+s\b/g, '’s')
  const excerptEnd = prompt.length > 500 ? prompt.lastIndexOf(' ', 480) : -1
  const promptText = (text: string) =>
    highlight(text, example.promptHighlights, (phrase) => (
      <mark className="deliverable-mark">{phrase}</mark>
    ))

  return (
    <div className="se-gallery case-workspace-transcript" data-stage={stage}>
      <div id="se-case-view" data-case={example.caseId}>
        <div className="page">
          <article className="showcase">
            <div className="conversation">
              <div className="case-workspace-message">
                <div className="user-label">User</div>
                <div className="prompt">
                  {excerptEnd > 0 ? (
                    <details className="case-workspace-full-prompt">
                      <summary>{promptText(prompt.slice(0, excerptEnd))}…</summary>
                      <p>{promptText(prompt.slice(excerptEnd + 1))}</p>
                    </details>
                  ) : (
                    <p>{promptText(prompt)}</p>
                  )}
                </div>
                {attachments.length > 0 && (
                  <ul
                    className="case-workspace-attachments"
                    aria-label="Files attached to the message"
                  >
                    {attachments.map((name) => (
                      <li
                        className="case-workspace-attachment"
                        data-workspace-attachment={name}
                        key={name}
                      >
                        <FileIcon name={name} />
                        <span>
                          <b>{name}</b>
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              <div className="case-workspace-thinking" role="status">
                <i aria-hidden="true" />
                <span>Reviewing the request</span>
              </div>
              {(inputs.length > 0 || connectors.length > 0) && (
                <div className="case-workspace-retrieval">
                  <div className="case-workspace-search" role="status">
                    <i aria-hidden="true" />
                    <span>
                      {readingAttachments
                        ? 'Reading attached files'
                        : findingSources
                          ? 'Finding sources'
                          : ''}
                    </span>
                  </div>
                  {inputs.length > 0 && (
                    <div className="case-workspace-used">
                      <span className="case-workspace-used-label">
                        <span className="case-workspace-used-check" aria-hidden="true">
                          ✓
                        </span>
                        {example.notes ? 'Notes used:' : 'Related files found:'}{' '}
                        <b className="case-workspace-complete-count">{inputs.length}</b>
                        <b
                          className="case-workspace-live-count"
                          data-workspace-count
                          aria-hidden="true"
                        >
                          0
                        </b>
                      </span>
                      <ul aria-label={example.notes ? 'Source notes' : 'Source files'}>
                        {inputs.map((name) => (
                          <li
                            data-workspace-target={name}
                            key={name}
                            aria-label={name}
                            title={name}
                          >
                            <FileIcon name={name} />
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                  {connectors.length > 0 && (
                    <ul className="case-workspace-connectors" aria-label="Example connectors">
                      {connectors.map(({ id, icon, label, exampleSource }) => (
                        <li title={exampleSource} key={id}>
                          <img src={icon} alt="" width="18" height="18" />
                          {label}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
              {memory?.mode === 'recall' && <Memory memory={memory} />}
              {followUp && showDraft && (
                <>
                  <div className="agent" data-workspace-first-answer>
                    <p className="agent-label">Noumi</p>
                    <div className="completion-reply">
                      <p>{followUp.firstReply}</p>
                    </div>
                  </div>
                  {stage !== 'first-answer' && (
                    <div className="case-workspace-message" data-workspace-follow-up>
                      <div className="user-label">User</div>
                      <div className="prompt">
                        <p>{followUp.request}</p>
                      </div>
                    </div>
                  )}
                </>
              )}
              <div
                className="agent"
                data-workspace-reply
                hidden={stage === 'first-answer' || stage === 'follow-up'}
              >
                <p className="agent-label">Noumi</p>
                <div className="completion-reply">
                  <details className="completion-status">
                    <summary>
                      <span aria-hidden="true">✓</span>{' '}
                      {example.duration ? 'Completed in ~' + example.duration : 'Completed'}{' '}
                      <span aria-hidden="true" className="completion-chevron" />
                    </summary>
                    <div className="completion-detail">
                      {example.duration && 'Estimated time for this example. '}
                      {example.notes ? (
                        <>
                          {inputs.length} interview note · {outputs.length} replies shown.
                        </>
                      ) : (
                        <>
                          {inputs.length} {inputs.length === 1 ? 'source file' : 'source files'}{' '}
                          selected · {outputs.length}{' '}
                          {outputs.length === 1 ? 'deliverable' : 'deliverables'} shown.
                        </>
                      )}
                    </div>
                  </details>{' '}
                  <p>
                    {highlight(example.result, example.resultHighlights, (phrase) => (
                      <b>{phrase}</b>
                    ))}
                  </p>
                </div>
              </div>
              {memory?.mode === 'record' && <Memory memory={memory} />}
            </div>
            <CaseArtifactRail files={visibleFiles} />
          </article>
        </div>
      </div>
    </div>
  )
}
