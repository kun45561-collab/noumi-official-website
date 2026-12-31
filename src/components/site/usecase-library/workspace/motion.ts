import type { FileLocation } from './workspace-data'

export type WorkspaceStage =
  | 'result'
  | 'message'
  | 'thinking'
  | 'attachments'
  | 'search'
  | 'memory'
  | 'first-answer'
  | 'follow-up'
  | 'answer'
  | 'memory-record'
  | 'artifacts'
  | 'preview'

type MotionOptions = {
  root: HTMLElement
  sourcesByScope: Record<FileLocation, string[]>
  attachments: string[]
  hasConnectors: boolean
  hasFollowUp?: boolean
  memoryMode?: string
  setStage: (stage: WorkspaceStage) => void
  setScope: (scope: FileLocation) => void
  done: (keepPreviewInView: boolean) => void
}

const searchOrder: FileLocation[] = ['shared', 'mine']
const scrollKeys = new Set(['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', 'Home', 'End', ' '])
const flightTime = 310

function viewport() {
  const header = document.querySelector('[data-official-nav]')?.getBoundingClientRect().bottom ?? 0
  return { top: Math.max(0, header) + 12, bottom: document.documentElement.clientHeight - 18 }
}

function visibleBetween(box: DOMRect, top: number, bottom: number) {
  const middle = box.top + box.height / 2
  return box.height > 0 && middle >= top && middle <= bottom
}

export function showWorkspaceResult(root: HTMLElement) {
  const start = root.querySelector('.agent') ?? root
  window.scrollBy({ top: start.getBoundingClientRect().top - viewport().top, behavior: 'instant' })
}

export function replayWorkspace({
  root,
  sourcesByScope,
  attachments,
  hasConnectors,
  hasFollowUp,
  memoryMode,
  setStage,
  setScope,
  done,
}: MotionOptions) {
  const controller = new AbortController()
  const { signal } = controller
  const effects = new Set<Animation>()
  const targets = new Map(
    Array.from(root.querySelectorAll<HTMLElement>('[data-workspace-target]'), (element) => [
      element.dataset.workspaceTarget!,
      element,
    ]),
  )
  const count = root.querySelector<HTMLElement>('[data-workspace-count]')
  const connectors = root.querySelector<HTMLElement>('.case-workspace-connectors')
  const status = root.querySelector('.case-workspace-search span')
  const flightLayer = document.createElement('div')
  flightLayer.className = 'case-workspace-flights'
  flightLayer.setAttribute('aria-hidden', 'true')
  root.appendChild(flightLayer)

  let landed = 0
  let followPlayback = true
  const stopFollowing = () => {
    followPlayback = false
  }
  window.addEventListener('wheel', stopFollowing, { passive: true, signal })
  window.addEventListener('touchmove', stopFollowing, { passive: true, signal })
  window.addEventListener(
    'keydown',
    (event) => {
      if (scrollKeys.has(event.key)) stopFollowing()
    },
    { signal },
  )

  function delay(ms: number) {
    return new Promise<void>((resolve, reject) => {
      signal.throwIfAborted()
      const timer = window.setTimeout(() => {
        signal.removeEventListener('abort', cancel)
        resolve()
      }, ms)
      function cancel() {
        window.clearTimeout(timer)
        reject(signal.reason)
      }
      signal.addEventListener('abort', cancel, { once: true })
    })
  }

  function animate(element: Element, keyframes: Keyframe[], timing: KeyframeAnimationOptions) {
    const animation = element.animate(keyframes, timing)
    effects.add(animation)
    return animation
  }

  async function reveal(element: Element | null, visibleHeight = Infinity) {
    if (!element || !followPlayback) return
    const { top: viewportTop, bottom } = viewport()
    let top = viewportTop
    const searchTree = root.querySelector<HTMLElement>(
      '[data-workspace-stage="search"] .case-workspace-workspace',
    )
    if (searchTree && getComputedStyle(searchTree).position === 'sticky') {
      top += searchTree.offsetHeight + 10
    }
    const box = element.getBoundingClientRect()
    const height = Math.min(visibleHeight, box.height, bottom - top)
    const delta = box.top < top ? box.top - top : Math.max(0, box.top + height - bottom)
    if (Math.abs(delta) < 3) return
    window.scrollBy({ top: delta, behavior: 'smooth' })
    await delay(360)
  }

  async function beat(stage: WorkspaceStage, selector: string, duration: number, height?: number) {
    setStage(stage)
    await reveal(root.querySelector(selector), height)
    await delay(duration)
  }

  async function showMemory(mode: 'recall' | 'record') {
    setStage(mode === 'recall' ? 'memory' : 'memory-record')
    const memory = root.querySelector('[data-memory-mode="' + mode + '"]')
    await reveal(memory)
    memory?.setAttribute('data-memory-animate', '')
    try {
      await delay(680)
    } finally {
      memory?.removeAttribute('data-memory-animate')
    }
  }

  function arrive(name: string) {
    const target = targets.get(name)
    if (!target || target.hasAttribute('data-workspace-arrived')) return
    target.dataset.workspaceArrived = ''
    if (count) count.textContent = String(++landed)
    animate(
      target,
      [
        { opacity: 0.45, transform: 'scale(.8)' },
        { opacity: 1, transform: 'none' },
      ],
      {
        duration: 145,
        easing: 'ease-out',
      },
    )
  }

  async function deliver(name: string, icon: Element | null, index: number) {
    const target = targets.get(name)
    if (!target) return
    await delay(index * 54)
    const start = icon?.getBoundingClientRect()
    const end = target.getBoundingClientRect()
    const frame = flightLayer.getBoundingClientRect()
    const { top, bottom } = viewport()
    if (
      !icon ||
      !start ||
      !visibleBetween(start, top, bottom) ||
      !visibleBetween(end, top, bottom)
    ) {
      arrive(name)
      return
    }

    const x = start.left + start.width / 2
    const y = start.top + start.height / 2
    const dx = end.left + end.width / 2 - x
    const dy = end.top + end.height / 2 - y
    const clone = document.createElement('span')
    clone.className = 'case-workspace-flight'
    clone.dataset.workspaceFlight = name
    clone.appendChild(icon.cloneNode(true))
    clone.style.left = x - frame.left - 12 + 'px'
    clone.style.top = y - frame.top - 12 + 'px'
    flightLayer.appendChild(clone)

    try {
      const flight = animate(
        clone,
        [
          { opacity: 0.65, transform: 'translate(0, 0) scale(.8)', offset: 0 },
          { opacity: 1, transform: 'translate(0, 0) scale(1)', offset: 0.12 },
          { opacity: 0.35, transform: 'translate(' + dx + 'px, ' + dy + 'px) scale(.8)' },
        ],
        { duration: flightTime, easing: 'cubic-bezier(.25,.07,.22,1)', fill: 'forwards' },
      )
      // The first animation frame can start after a timer would. Keep the icon at
      // its destination until the counter is updated, even on a busy frame.
      await flight.finished
      signal.throwIfAborted()
      arrive(name)
    } finally {
      clone.remove()
    }
  }

  async function readAttachments() {
    setStage('attachments')
    await reveal(root.querySelector('.case-workspace-retrieval'))
    const attachmentIcons = new Map(
      Array.from(root.querySelectorAll<HTMLElement>('[data-workspace-attachment]'), (chip) => [
        chip.dataset.workspaceAttachment,
        chip.querySelector('[data-file-format]'),
      ]),
    )
    await delay(150)
    await Promise.all(
      attachments.map((name, index) => deliver(name, attachmentIcons.get(name) ?? null, index)),
    )
    await delay(170)
  }

  async function search(scope: FileLocation, names: string[]) {
    setScope(scope)
    if (status) status.textContent = scope === 'shared' ? 'Searching Library' : 'Searching Project'
    const tree = root.querySelector<HTMLElement>('[data-workspace-tree-scroll]')
    if (!tree) return
    const remaining = new Set(names)
    const rows = Array.from(tree.querySelectorAll<HTMLElement>('[data-workspace-source]')).filter(
      (row) => remaining.delete(row.dataset.workspaceSource!),
    )
    await reveal(root.querySelector('.case-workspace-retrieval'))

    // A tall tree can reach its scroll limit while the last files are still below the
    // window. Keep the scrollport inside the visible area until the icons have landed.
    const room = Math.floor(viewport().bottom - tree.getBoundingClientRect().top)
    if (followPlayback && room >= 34 && tree.clientHeight > room) {
      tree.style.minHeight = '0'
      tree.style.maxHeight = room + 'px'
      try {
        await scan(tree, rows)
      } finally {
        tree.style.removeProperty('min-height')
        tree.style.removeProperty('max-height')
      }
    } else {
      await scan(tree, rows)
    }
  }

  async function scan(tree: HTMLElement, rows: HTMLElement[]) {
    const sweep = tree.querySelector<HTMLElement>('[data-workspace-scan]')
    if (sweep && rows.length) {
      sweep.style.top = tree.scrollTop + 'px'
      const distance = Math.min(tree.clientHeight - sweep.offsetHeight, 164)
      animate(
        sweep,
        [
          { opacity: 0.85, transform: 'translateY(0)' },
          { opacity: 0, transform: 'translateY(' + Math.max(0, distance) + 'px)' },
        ],
        { duration: 280, easing: 'ease-out' },
      )
      await delay(200)
    }

    for (let index = 0; index < rows.length; ) {
      const bounds = tree.getBoundingClientRect()
      const view = viewport()
      const top = Math.max(bounds.top, view.top)
      const bottom = Math.min(bounds.bottom, view.bottom)
      const onScreen = bottom - top >= 34
      const clipTop = onScreen ? top : bounds.top
      const clipBottom = onScreen ? bottom : bounds.bottom
      const first = rows[index].getBoundingClientRect()
      if (!visibleBetween(first, clipTop, clipBottom)) {
        tree.scrollTop += first.top - clipTop - 5
      }
      const batch = [rows[index++]]
      while (
        index < rows.length &&
        visibleBetween(rows[index].getBoundingClientRect(), clipTop, clipBottom)
      ) {
        batch.push(rows[index++])
      }

      batch.forEach((row) => row.setAttribute('data-workspace-hit', ''))
      await delay(110)
      await Promise.all(
        batch.map((row, position) =>
          deliver(
            row.dataset.workspaceSource!,
            row.querySelector('.case-workspace-tree-icon'),
            position,
          ),
        ),
      )
      await delay(100)
      batch.forEach((row) => row.removeAttribute('data-workspace-hit'))
    }
  }

  async function findSources() {
    setStage('search')
    const panel = root.querySelector<HTMLElement>('.case-workspace-workspace')
    if (panel && getComputedStyle(panel).position !== 'sticky') await reveal(panel)
    for (const scope of searchOrder) {
      const names = sourcesByScope[scope]
      if (names.length) await search(scope, names)
    }
    if (hasConnectors && connectors) {
      if (status) status.textContent = 'Reviewing connected sources'
      connectors.dataset.workspaceConnectorsReady = ''
      animate(
        connectors,
        [
          { opacity: 0, transform: 'translateY(5px)' },
          { opacity: 1, transform: 'none' },
        ],
        {
          duration: 250,
          easing: 'ease-out',
        },
      )
      await reveal(root.querySelector('.case-workspace-retrieval'))
      await delay(420)
    }
  }

  async function run() {
    await reveal(root.querySelector('.case-workspace-message'))
    await delay(420)
    await beat('thinking', '.case-workspace-thinking', 400)
    if (attachments.length) await readAttachments()
    if (hasConnectors || searchOrder.some((scope) => sourcesByScope[scope].length))
      await findSources()
    if (memoryMode === 'recall') {
      await showMemory('recall')
    }
    if (hasFollowUp) {
      await beat('first-answer', '[data-workspace-first-answer]', 1250)
      await beat('follow-up', '[data-workspace-follow-up]', 1200)
    }
    await beat('answer', '[data-workspace-reply]', hasFollowUp ? 1200 : 610)
    if (memoryMode === 'record') {
      await showMemory('record')
    }
    await beat('artifacts', '.output-strip', 460)
    await beat('preview', '.preview-carousel', 520, 230)
  }

  function cancel() {
    controller.abort()
    effects.forEach((effect) => effect.cancel())
    flightLayer.remove()
    root.querySelectorAll('[data-workspace-hit]').forEach((row) => {
      row.removeAttribute('data-workspace-hit')
    })
    targets.forEach((target) => target.removeAttribute('data-workspace-arrived'))
    connectors?.removeAttribute('data-workspace-connectors-ready')
    if (count) count.textContent = '0'
  }

  function finish() {
    if (signal.aborted) return
    cancel()
    done(followPlayback && root.dataset.workspaceStage === 'preview' && !document.hidden)
  }

  document.addEventListener(
    'visibilitychange',
    () => {
      if (document.hidden) finish()
    },
    { signal },
  )
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)')
  reducedMotion.addEventListener(
    'change',
    (event) => {
      if (event.matches) finish()
    },
    { signal },
  )
  void run()
    .catch((error: unknown) => {
      if (!signal.aborted) console.error('Could not replay the workspace example', error)
    })
    .finally(finish)

  return cancel
}
