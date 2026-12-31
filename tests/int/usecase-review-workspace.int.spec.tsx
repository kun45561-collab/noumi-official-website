import { act, cleanup, fireEvent, render } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { CaseWorkspace } from '@/components/site/usecase-library/workspace/CaseWorkspace'
import {
  caseWorkspaceData,
  type FileNode,
} from '@/components/site/usecase-library/workspace/workspace-data'
import { USECASE_CATALOG } from '@/lib/site/usecase-library-examples'
import { reviewExamples } from '@/lib/site/usecase-library-review-examples'
import { cardOutputs } from '@/components/site/usecase-library/card-outputs'

const slugs = USECASE_CATALOG.map(({ slug }) => slug)
const filenames = (nodes: FileNode[]): string[] =>
  nodes.flatMap((node) => (typeof node === 'string' ? [node] : filenames(node.children)))

describe('Workspace inputs, outputs and single-turn reviews', () => {
  it('preserves each input once and introduces only its actual outputs in all 30 examples', () => {
    expect(USECASE_CATALOG).toHaveLength(30)
    for (const example of USECASE_CATALOG) {
      const workspace = caseWorkspaceData(example, slugs)
      const initial = filenames([...workspace.tree.mine, ...workspace.tree.shared])
      const final = filenames([...workspace.completedTree.mine, ...workspace.completedTree.shared])
      const outputNames = workspace.outputs.map(({ filename }) => filename)
      for (const input of example.inputs)
        expect(
          initial.filter((name) => name === input),
          example.slug,
        ).toHaveLength(1)
      for (const output of outputNames) {
        expect(initial, example.slug).not.toContain(output)
        expect(
          final.filter((name) => name === output),
          example.slug,
        ).toHaveLength(1)
      }
      expect(final.sort(), example.slug).toEqual([...initial, ...outputNames].sort())
      if (!example.evidence) continue
      expect(workspace.draftTree).toBeNull()
      expect(workspace.followUp).toBeUndefined()
      expect(workspace.sourcesByScope.mine.length).toBeGreaterThan(1)
      expect(workspace.sourcesByScope.shared.length).toBeGreaterThan(1)
      expect(filenames(workspace.tree.shared).length).toBeGreaterThan(
        workspace.sourcesByScope.shared.length,
      )
      expect(workspace.promptHighlights.length).toBeGreaterThan(0)
      expect(workspace.resultHighlights.length).toBeGreaterThan(0)
      expect(workspace.attachments).toEqual([])
      expect(workspace.sources).toEqual(example.inputs)
      expect(workspace.connectors).toEqual([])
      expect(workspace.memory).toBeNull()
      expect(workspace.outputs.every((item) => item.kind === 'preview')).toBe(true)
      const proposal = example.id === 'R01'
      expect(cardOutputs(example)).toMatchObject([
        { format: proposal ? 'word' : 'excel', count: proposal ? 1 : 2 },
      ])
      expect(workspace.outputs).toHaveLength(1)
      expect(workspace.originals).toHaveLength(proposal ? 0 : 1)
      expect(example.files.map(({ previews }) => previews.length)).toEqual(proposal ? [4] : [4, 4])
    }
  })

  it('shares the evaluation project and library with the ROI and agenda replays', () => {
    const paths = (nodes: FileNode[], prefix = ''): string[] =>
      nodes.flatMap((node) =>
        typeof node === 'string' ? [prefix + node] : paths(node.children, prefix + node.name + '/'),
      )
    const adjacent = USECASE_CATALOG.filter(({ id }) => ['P08', 'P09'].includes(id))
    expect(adjacent).toHaveLength(2)
    const [proposal, questionnaire] = reviewExamples.map((ex) => caseWorkspaceData(ex, slugs))
    expect(proposal.tree).toEqual(questionnaire.tree)
    const added = [
      'AsterVale/02_Opportunity/AsterVale_Willow_Estimate.xlsx',
      'AsterVale/03_Meetings/AsterVale_Willow_Discovery_Notes.docx',
      'AsterVale/03_Meetings/AsterVale_Control_Owner_Notes.md',
      'AsterVale/03_Deliverables/RFP_Response/AsterVale_Security_Questionnaire_v1.0.xlsx',
    ]
    for (const native of adjacent) {
      const before = caseWorkspaceData(native, slugs).completedTree
      expect(proposal.tree.shared).toEqual(before.shared)
      expect(paths(proposal.tree.mine).sort()).toEqual([...paths(before.mine), ...added].sort())
    }
    expect(paths(proposal.completedTree.mine)).toContain(
      'AsterVale/03_Deliverables/Proposal/AsterVale_Willow_Consulting_Proposal.docx',
    )
    expect(paths(questionnaire.completedTree.mine)).toContain(
      'AsterVale/03_Deliverables/RFP_Response/AsterVale_Security_Questionnaire_v1.1.xlsx',
    )
    expect(questionnaire.sourcesByScope.mine).toContain(questionnaire.originals[0].filename)
    expect(proposal.sources).not.toContain('AsterVale_Quote.xlsx')
    expect(questionnaire.sources).not.toContain('AsterVale_Willow_Estimate.xlsx')
  })

  const original = {
    animate: HTMLElement.prototype.animate,
    scrollTo: HTMLElement.prototype.scrollTo,
    showModal: HTMLDialogElement.prototype.showModal,
    close: HTMLDialogElement.prototype.close,
  }
  let reduced = false
  beforeEach(() => {
    reduced = false
    vi.useFakeTimers()
    vi.stubGlobal(
      'ResizeObserver',
      class {
        observe() {}
        disconnect() {}
      },
    )
    vi.stubGlobal('matchMedia', (query: string) => ({
      matches: reduced && query.includes('prefers-reduced-motion'),
      addEventListener: vi.fn(),
    }))
    vi.stubGlobal('scrollBy', vi.fn())
    HTMLElement.prototype.animate = vi.fn(() => ({ cancel: vi.fn() }) as unknown as Animation)
    HTMLElement.prototype.scrollTo = vi.fn()
    HTMLDialogElement.prototype.showModal = function () {
      this.open = true
    }
    HTMLDialogElement.prototype.close = function () {
      this.open = false
      this.dispatchEvent(new Event('close'))
    }
  })
  afterEach(() => {
    cleanup()
    HTMLElement.prototype.animate = original.animate
    HTMLElement.prototype.scrollTo = original.scrollTo
    HTMLDialogElement.prototype.showModal = original.showModal
    HTMLDialogElement.prototype.close = original.close
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })

  it.each(reviewExamples)(
    'plays $slug in order and opens every preview without downloads',
    async (example) => {
      const data = caseWorkspaceData(example, slugs)
      const { container } = render(
        <CaseWorkspace
          example={data}
          intro={{
            heading: example.name,
            introduction: example.summary,
            tryHref: 'https://app.noumi.ai/auth',
          }}
        />,
      )
      const find = <T extends HTMLElement>(selector: string) =>
        container.querySelector<T>(selector)!
      const play = find<HTMLButtonElement>('[data-replay-action]')
      expect(play.disabled).toBe(false)
      expect(play.hasAttribute('aria-busy')).toBe(false)
      const stage = () => find('[data-workspace-stage]').dataset.workspaceStage
      const treeOutputs = () =>
        Array.from(
          container.querySelectorAll<HTMLAnchorElement>('.case-workspace-file a'),
          (node) => node.getAttribute('href'),
        )
      const outputUrls = example.files.map(({ url }) => url)
      expect(stage()).toBe('result')
      expect(treeOutputs().sort()).toEqual([...outputUrls].sort())
      fireEvent.click(play)
      expect(stage()).toBe('message')
      expect(treeOutputs()).toEqual([])
      expect(container.querySelectorAll('[data-workspace-source]')).toHaveLength(
        data.sourcesByScope.shared.length,
      )
      expect(container.querySelector('[data-workspace-first-answer]')).toBeNull()
      expect(container.querySelector('[data-workspace-follow-up]')).toBeNull()
      const visited = new Set<string>()
      for (let tick = 0; tick < 250 && stage() !== 'result'; tick++) {
        await act(async () => {
          await vi.advanceTimersByTimeAsync(100)
        })
        visited.add(stage()!)
      }
      expect([...visited]).toEqual([
        'message',
        'thinking',
        'search',
        'answer',
        'artifacts',
        'preview',
        'result',
      ])
      expect(treeOutputs().sort()).toEqual([...outputUrls].sort())
      expect(container.querySelectorAll('[download]')).toHaveLength(0)

      for (const [index, file] of example.files.entries()) {
        const fileLink = find<HTMLAnchorElement>('.case-workspace-file a[href="' + file.url + '"]')
        fireEvent.click(fileLink)
        expect(find<HTMLDialogElement>('dialog').open).toBe(true)
        expect(fileLink.textContent).toBe(file.label)
        expect(find('#se-modal-title').textContent).toBe(file.label)
        expect(find('#se-modal-title').title).toBe(file.filename)
        fireEvent.click(find('#se-close-preview'))
        expect(document.activeElement).toBe(fileLink)
        fireEvent.click(find('[data-choose="' + index + '"]'))
        const opener = find<HTMLButtonElement>('.preview-rail .page-image')
        opener.focus()
        fireEvent.click(opener)
        const dialog = find<HTMLDialogElement>('dialog')
        expect(dialog.open).toBe(true)
        expect(find('#se-modal-original').hidden).toBe(true)
        for (const [i, page] of file.previews.entries()) {
          if (i) fireEvent.keyDown(dialog, { key: 'ArrowRight' })
          expect(find('#se-modal-image').getAttribute('src')).toBe(page.src)
        }
        for (const page of file.previews.slice(0, -1).reverse()) {
          fireEvent.keyDown(dialog, { key: 'ArrowLeft' })
          expect(find('#se-modal-image').getAttribute('src')).toBe(page.src)
        }
        fireEvent.click(find('#se-close-preview'))
        expect(dialog.open).toBe(false)
        expect(document.activeElement).toBe(opener)
      }

      const search = find<HTMLInputElement>('input[type="search"]')
      for (const file of example.files) {
        for (const value of [file.label, file.filename]) {
          fireEvent.change(search, { target: { value } })
          expect(treeOutputs()).toEqual([file.url])
        }
      }
      fireEvent.change(search, { target: { value: example.inputs[0] } })
      expect(treeOutputs()).toEqual([])
      fireEvent.change(search, { target: { value: '' } })
      expect(treeOutputs().sort()).toEqual([...outputUrls].sort())
      reduced = true
      fireEvent.click(play)
      expect(stage()).toBe('result')
      expect(find('[data-choose="0"]').getAttribute('aria-pressed')).toBe('true')
      expect(treeOutputs().sort()).toEqual([...outputUrls].sort())
    },
  )
})
