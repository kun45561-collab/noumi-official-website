'use client'

import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { CaseDemoHeader, type CaseDemoIntro } from '../CaseDemoHeader'
import { SourceTree } from './SourceTree'
import { Transcript } from './Transcript'
import { replayWorkspace, showWorkspaceResult, type WorkspaceStage } from './motion'
import type { FileLocation, WorkspaceExample } from './workspace-data'
import './workspace.css'

export function CaseWorkspace({
  example,
  intro,
}: {
  example: WorkspaceExample
  intro: CaseDemoIntro
}) {
  const demoId = useId()
  const root = useRef<HTMLElement>(null)
  const panel = useRef<HTMLDivElement>(null)
  const cancelReplay = useRef<(() => void) | null>(null)
  const browseScroll = useRef<number | null>(null)
  const [stage, setStage] = useState<WorkspaceStage>('result')
  const [scope, setScope] = useState<FileLocation>('mine')
  const playing = stage !== 'result'
  const showOutputs = stage === 'result' || stage === 'artifacts' || stage === 'preview'
  const showSelection =
    showOutputs || stage === 'memory' || stage === 'answer' || stage === 'memory-record'

  useEffect(() => () => cancelReplay.current?.(), [])
  useLayoutEffect(() => {
    if (playing || browseScroll.current === null) return
    const tree = root.current?.querySelector('[data-workspace-tree-scroll]')
    if (tree) tree.scrollTop = browseScroll.current
    browseScroll.current = null
  }, [playing])

  function replay() {
    if (cancelReplay.current || !root.current || !panel.current) return
    const surface = root.current
    const body = panel.current
    const first = surface.querySelector<HTMLButtonElement>('[data-choose="0"]')
    if (first?.getAttribute('aria-pressed') === 'false') first.click()
    surface.querySelector('.output-choices')?.scrollTo({ left: 0, behavior: 'instant' })
    surface.querySelector('.preview-rail')?.scrollTo({ left: 0, behavior: 'instant' })
    const cover = surface.querySelector<HTMLImageElement>('.preview-rail img')
    if (cover) cover.loading = 'eager'
    surface
      .querySelectorAll<HTMLDetailsElement>(
        '.completion-status, .case-workspace-full-prompt, .case-workspace-memory',
      )
      .forEach((details) => {
        details.open = false
      })
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      showWorkspaceResult(surface)
      return
    }

    browseScroll.current = surface.querySelector('[data-workspace-tree-scroll]')?.scrollTop ?? 0
    if (matchMedia('(min-width: 721px)').matches) {
      body.style.minHeight =
        Math.min(body.offsetHeight, document.documentElement.clientHeight * 0.8) + 'px'
    }
    const initialScope =
      !example.attachments.length && example.sourcesByScope.shared.length ? 'shared' : 'mine'
    flushSync(() => {
      setScope(initialScope)
      setStage('message')
    })
    const tree = surface.querySelector('[data-workspace-tree-scroll]')
    if (tree) tree.scrollTop = 0

    cancelReplay.current = replayWorkspace({
      root: surface,
      sourcesByScope: example.sourcesByScope,
      attachments: example.attachments,
      hasConnectors: example.connectors.length > 0,
      memoryMode: example.memory?.mode,
      setStage: (next) => flushSync(() => setStage(next)),
      setScope: (next) => flushSync(() => setScope(next)),
      done(keepPreviewInView) {
        const preview = keepPreviewInView ? surface.querySelector('.preview-carousel') : null
        const previewTop = preview?.getBoundingClientRect().top
        body.style.removeProperty('min-height')
        cancelReplay.current = null
        flushSync(() => {
          setScope(scope)
          setStage('result')
        })
        if (preview && previewTop !== undefined) {
          window.scrollBy({
            top: preview.getBoundingClientRect().top - previewTop,
            behavior: 'instant',
          })
        }
      },
    })
  }

  return (
    <>
      <CaseDemoHeader
        intro={intro}
        demoId={demoId}
        onPlay={replay}
        playLabel={playing ? 'Playing…' : 'Play'}
        playDisabled={playing}
      />
      <section
        id={demoId}
        className="case-workspace"
        ref={root}
        data-workspace-stage={stage}
        aria-label="Noumi workspace example"
      >
        <div className="case-workspace-shell" ref={panel}>
          <SourceTree
            scope={scope}
            onScopeChange={setScope}
            playing={playing}
            showSelection={showSelection}
            tree={showOutputs ? example.completedTree : example.tree}
            outputs={example.outputs}
            sources={example.sources}
            attachments={example.attachments}
          />
          <Transcript stage={stage} example={example} />
        </div>
      </section>
    </>
  )
}
