'use client'

import { useEffect, useRef, useState, type ReactNode } from 'react'
import {
  ConnectedExample,
  ExampleBrand,
  ExampleMaterial,
  ExampleReply,
  QuestionSize,
  ReplySize,
  ToolCall,
  ToolCallSize,
} from './ConnectedExample'
import { CloseIcon, CopyIcon } from './PluginIcons'
import { copyPluginText } from './copyPluginText'
import type { ExampleTask } from './exampleLibrary'
import { ReturnsBoard } from './ReturnsBoard'
import './ConnectedWork.css'
import './ConnectedWorkspace.css'

type Message = Extract<ExampleTask, { quote: string }>
type Paper = Exclude<ExampleTask, Message>

function DraftCopy({ text }: { text: string }) {
  const [feedback, setFeedback] = useState('')
  useEffect(() => {
    if (!feedback) return
    const timer = setTimeout(() => setFeedback(''), 1800)
    return () => clearTimeout(timer)
  }, [feedback])
  return (
    <button
      type="button"
      className="ce-copy"
      aria-label={feedback || 'Copy draft'}
      onClick={async () =>
        setFeedback((await copyPluginText(text, 'draft')) ? 'Copied' : 'Copy failed')
      }
    >
      {feedback ? <span role="status">{feedback}</span> : <CopyIcon size={16} />}
    </button>
  )
}

function Correspondence({
  task,
  app,
  question,
}: {
  task: Message
  app: string
  question?: ReactNode
}) {
  return (
    <div className="cw-mail-thread" aria-hidden={question ? undefined : true}>
      {question ?? <QuestionSize text={task.prompt} />}
      <div className="cw-call" data-motion={question ? true : undefined}>
        {question ? (
          <ToolCall app={app} working={task.working} complete={task.complete} />
        ) : (
          <ToolCallSize working={task.working} complete={task.complete} />
        )}
      </div>
      <figure className="cw-excerpt" data-motion={question ? true : undefined}>
        <figcaption>
          <b>{task.author}</b> <span>{task.title}</span>
        </figcaption>
        <blockquote>{task.quote}</blockquote>
        <div data-motion={question ? true : undefined}>
          <b>{task.reference}</b> {task.detail}
        </div>
      </figure>
      <div className="cw-message">
        {task.draft && (
          <div data-motion={question ? true : undefined} className="cw-draft">
            {task.draft}
            {question && <DraftCopy text={task.result} />}
          </div>
        )}
        {question ? <ExampleReply text={task.result} /> : <ReplySize text={task.result} />}
      </div>
    </div>
  )
}

// Evidence coordinates are percentages of the source PDF crop, shared by
// the small preview and the scrollable, full-resolution document.
function region([x, y, w, h]: number[]) {
  return { left: x + '%', top: y + '%', width: w + '%', height: h + '%' }
}

function Highlight({ area, mark }: { area: number[]; mark?: string }) {
  return (
    <span className="cw-highlight" data-motion data-mark={mark} style={region(area)}>
      {mark === 'ring' && (
        <svg viewBox="0 0 320 60" fill="none" preserveAspectRatio="none" aria-hidden="true">
          <path
            data-motion
            d="M258 7C204 0 25 1 9 26S80 57 171 55 315 45 314 29 280 8 229 6"
            pathLength="1"
            stroke="#b5331b"
            strokeWidth="3.4"
            strokeLinecap="round"
          />
        </svg>
      )}
    </span>
  )
}

function PaperPreview({
  task,
  app,
  path,
  board,
  workspace,
}: {
  task: Paper
  app: string
  path: string
  board?: ReactNode
  workspace: boolean
}) {
  const modal = useRef<HTMLDialogElement>(null)
  const sheet = useRef<HTMLButtonElement>(null)
  const [zoom, setZoom] = useState(false)
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading')
  const thumb = useRef<HTMLImageElement>(null)
  useEffect(() => {
    let active = true
    thumb.current?.decode().then(
      () => active && setStatus('ready'),
      () => active && setStatus('error'),
    )
    return () => {
      active = false
    }
  }, [])
  function toggleZoom() {
    setZoom(!zoom)
    if (!zoom)
      requestAnimationFrame(() => {
        const marks = sheet.current?.querySelectorAll('.cw-highlight')
        const target = marks?.item(marks.length - 1) ?? sheet.current?.querySelector('img')
        target?.scrollIntoView({ block: 'center', inline: 'center', behavior: 'instant' })
      })
  }

  const pdf = path + '.pdf'
  const image = path + '.webp'
  const marks = (
    <>
      {task.focus && <Highlight area={task.focus} mark={task.mark} />}
      {task.second && <Highlight area={task.second} mark={task.mark} />}
    </>
  )
  return (
    <div
      className={workspace ? 'cw-desk' : 'cv-output cw-desk'}
      data-waiting={!board && status === 'loading'}
    >
      <div className="cw-material-head">
        <ExampleMaterial app={app} title={task.title} />
      </div>
      <div className="cw-material-body" data-board={board ? '' : undefined}>
        {status === 'error' ? (
          <a href={pdf} target="_blank" rel="noopener noreferrer">
            {task.title}
          </a>
        ) : (
          <button
            type="button"
            className="cw-thumb"
            aria-label={'Enlarge ' + task.title}
            aria-haspopup="dialog"
            data-plugin-action="open_example"
            onClick={() => modal.current?.showModal()}
          >
            {board ?? (
              <span className="cw-paper" data-motion>
                <img ref={thumb} src={image} width="1600" height="1000" alt={task.title} />
                {!workspace &&
                  task.reveal?.map((area, i) => (
                    <span key={i} className="cw-uncover" data-motion style={region(area)} />
                  ))}
                {marks}
              </span>
            )}
          </button>
        )}
      </div>
      <dialog
        className="cw-dialog"
        aria-label={task.title}
        ref={modal}
        onClose={() => setZoom(false)}
        onClick={(e) => {
          if (e.target === e.currentTarget) modal.current?.close()
        }}
      >
        <div>
          <div className="cw-toolbar">
            <span>{task.title}</span>
            <a
              href={pdf}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="View printable document"
            >
              <svg
                width="19"
                height="19"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.7"
                strokeLinecap="round"
                aria-hidden="true"
              >
                <path d="M15 4h5v5M20 4 9 15M10 5H5a1 1 0 0 0-1 1v13a1 1 0 0 0 1 1h13a1 1 0 0 0 1-1v-5" />
              </svg>
            </a>
            <button
              type="button"
              onClick={toggleZoom}
              data-plugin-action={zoom ? 'zoom_out' : 'zoom_in'}
              aria-label={zoom ? 'Zoom out' : 'Zoom in'}
            >
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.7"
                strokeLinecap="round"
                aria-hidden="true"
              >
                <circle cx="10" cy="10" r="7" />
                <path d="m15 15 6 6M7 10h6" />
                {!zoom && <path d="M10 7v6" />}
              </svg>
            </button>
            <button
              type="button"
              onClick={() => modal.current?.close()}
              data-plugin-action="close_example"
              aria-label="Close preview"
            >
              <CloseIcon size={19} />
            </button>
          </div>
          <div className="cw-viewport">
            <button
              ref={sheet}
              type="button"
              aria-label={zoom ? 'Fit to screen' : 'Zoom in on evidence'}
              data-plugin-action={zoom ? 'zoom_out' : 'zoom_in'}
              onClick={toggleZoom}
              data-zoomed={zoom}
            >
              <img src={image} alt={task.title} width="1600" height="1000" />
              {marks}
            </button>
          </div>
        </div>
      </dialog>
    </div>
  )
}

export function ConnectedWork({
  app,
  slug,
  tasks,
}: {
  app: string
  slug: string
  tasks: ExampleTask[]
}) {
  const workspace = slug !== 'onedrive' && !('quote' in tasks[0])
  return (
    <ConnectedExample app={app} prompts={tasks} workspace={workspace}>
      {(task, question, index) =>
        'quote' in task ? (
          <div className="cw-mail">
            <Correspondence task={task} app={app} question={question} />
            {tasks.map((other) =>
              other !== task && 'quote' in other ? (
                <Correspondence key={other.label} task={other} app={app} />
              ) : null,
            )}
          </div>
        ) : (
          <div className={workspace ? 'cw-spread' : 'cv-scene cw-files'}>
            <div className={workspace ? 'cw-conversation' : 'cv-thread'}>
              {workspace && <ExampleBrand />}
              <div className={workspace ? 'cw-contents' : 'cv-exchange'}>
                {question}
                <div className="cw-call" data-motion>
                  <ToolCall app={app} working={task.working} complete={task.complete} />
                </div>
                <ExampleReply
                  text={task.result}
                  emphasis={task.emphasis}
                  start={workspace ? 0.44 : undefined}
                />
              </div>
              {!workspace &&
                tasks.map(
                  (other) =>
                    other !== task &&
                    !('quote' in other) && (
                      <div key={other.label} className="cv-exchange" aria-hidden="true">
                        <QuestionSize text={other.prompt} />
                        <div className="cw-call">
                          <ToolCallSize working={other.working} complete={other.complete} />
                        </div>
                        <ReplySize text={other.result} emphasis={other.emphasis} />
                      </div>
                    ),
                )}
            </div>
            {/* Size the shared grid to the longest of the three exchanges at this
                width. Only the active one renders controls, assets and motion. */}
            {workspace &&
              tasks.map((item) => (
                <div
                  key={item.label}
                  aria-hidden="true"
                  className="cw-fit"
                  data-question={item.prompt}
                  data-answer={item.result}
                />
              ))}
            <PaperPreview
              task={task}
              app={app}
              path={'/assets/plugins/works/' + slug + '-' + (index + 1)}
              workspace={workspace}
              board={
                slug === 'miro-mcp' && index < 2 ? <ReturnsBoard notes={index === 1} /> : undefined
              }
            />
          </div>
        )
      }
    </ConnectedExample>
  )
}
