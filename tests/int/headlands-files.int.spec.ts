// @vitest-environment node
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { USECASE_CATEGORIES } from '@/lib/site/usecase-library-routes'
import {
  renderFiles,
  sourceChips,
  visibleFiles,
  workspaceFiles,
} from '@/components/site/official/headlands/fileTree'
import { connectorsFor } from '@/components/site/official/headlands/artifactPanels'
import { demoDestination } from '@/components/site/official/headlands/examples'
import {
  conversation,
  docTab,
  documentActions,
  fileTools,
  versionContent,
  workName,
} from '@/components/site/official/headlands/workbenchUI'
import { openingFrame } from '@/components/site/official/headlands/openingFrame'
import markup from '@/components/site/official/headlands/markup.json'
import stories from '@/components/site/official/headlands/stories.json'
import { modelOptions } from '@/components/site/official/headlands/modelPicker'
import { spreadsheet } from '@/components/site/official/headlands/worksheet'
import models from '../../public/assets/home/headlands/models.json'
import documents from '@/components/site/official/headlands/sourceCatalog.json'
import records from '@/lib/site/usecase-library-records.json'
import files from '@/components/site/official/headlands/cases.json'

type Preview = {
  active?: number
  pages: {
    label: string
    image?: string
    thumbnail?: string
    previewSet?: string
    data?: unknown[][]
    columns?: string[]
    related?: (string | number)[][]
    lines?: string[]
  }[]
}
const catalog: Record<string, Preview> = documents
const keys = ['requirements', 'proposals', 'diagrams', 'slides', 'matrix', 'roi', 'prototypes']

describe('Home example workspaces', () => {
  it('uses the Use Cases order and names, with compact labels for the carousel', () => {
    expect(stories.map((s) => s.key)).toEqual(keys)
    expect(stories.map((s) => s.title)).toEqual(USECASE_CATEGORIES.map((c) => c.label))
    const frame = openingFrame(markup, stories)
    const titles = [...frame.matchAll(/id="tab-([^"]+)"[^>]*aria-label="([^"]+)"/g)]
    expect(titles.map(([, id]) => id)).toEqual(keys)
    expect(titles.map(([, , label]) => label.replaceAll('&amp;', '&'))).toEqual(
      USECASE_CATEGORIES.map((c) => c.label),
    )
    expect(frame).not.toContain('class="tab-text full-name"')
    for (const s of stories)
      expect(frame).toContain('class="tab-text short-name">' + s.label + '</span>')
  })
  it('keeps the staggered headline separate from the workspace description and action links', () => {
    const frame = openingFrame(markup, stories)
    const intro = frame.slice(0, frame.indexOf('</header>'))
    const title = intro.match(/<h1[^>]*>(.*?)<\/h1>/)?.[1] ?? ''
    expect(title).toContain('<span class="line">From complex requirements</span>')
    expect(title).toContain(
      '<span class="result"><span class="bridge">to</span> <span class="trustworthy">Trustworthy</span></span>',
    )
    expect(title).toContain('<span class="outcome">deliverables</span>')
    expect(title.replace(/<[^>]*>/g, '')).toBe(
      'From complex requirements to Trustworthy deliverables',
    )
    expect(title).not.toMatch(/<(a|svg|img|button)\b/)
    expect(frame).not.toContain('Explore the Use Case Library')
    const offer = intro.split('<div class="offer">')[1] ?? ''
    expect(offer).toContain('<h2 class="kicker">The specialized AI workspace for your project</h2>')
    expect(offer).toContain('<span>Start free</span><span class="promise">Get 500 credits')
    expect(offer).toContain('href="https://www.g2.com/products/noumi-ai/reviews"')
    expect(offer).toContain('href="/security"')
    expect(offer).toContain('href="{{productEntry}}" data-analytics-cta-id="home_hero_try_free"')
  })
  it('separates the static model list from the interactive stage tabs', () => {
    const frame = openingFrame(markup, stories)
    const switches = frame.slice(
      frame.indexOf('class="switches"'),
      frame.indexOf('class="project-frame"'),
    )
    const [models, picker] = switches.split('class="stage-picker"')
    expect(models).toContain('id="models"')
    expect(models).not.toContain('role="tab"')
    expect(models).toContain('<h3>Go with <span>strongest models</span></h3>')
    expect(frame).toContain('class="project-frame"')
    expect(frame).not.toContain('class="demo-window"')
    expect(picker).toContain('role="tablist"')
    // The menu uses different artwork. These are the moving parts of the stage icons.
    for (const part of ['check', 'fan', 'node', 'wedge', 'cell', 'lens', 'cursor'])
      expect(picker).toContain('class="' + part)
    expect(picker.match(/role="tab"/g)).toHaveLength(stories.length)
    expect(picker.match(/aria-selected="true"/g)).toHaveLength(1)
    expect(picker).toContain('data-step="-1"')
    expect(picker).toContain('data-step="1"')
    expect(frame.match(/class="workspace-trigger"/g)).toHaveLength(1)
    expect(frame.match(/id="workspace" role="tabpanel"/g)).toHaveLength(1)
  })
  it('shows a common project and keeps message times outside the copied text', () => {
    const first = openingFrame(markup, stories)
    expect(first).toContain('Files and messages are encrypted.')
    for (const story of stories) {
      const name = workName(story)
      expect(name).toContain('<b>My Project</b>')
      expect(name).toContain(story.topic)
      const sources = sourceChips(workspaceFiles(story.key), false)
      const thread = conversation(story, sources)
      expect(story.choices).toHaveLength(2)
      expect(thread.indexOf('class="conclusion"')).toBeLessThan(thread.indexOf('<details'))
      expect(thread).toContain('<details class="process">')
      expect(thread.indexOf(sources)).toBeGreaterThan(thread.indexOf('</summary>'))
      expect(thread.indexOf(sources)).toBeLessThan(thread.indexOf('</details>'))
      expect(first).not.toMatch(/id="(sourcePanel|backToResult)"|aria-label="Switch model"/)
      expect(thread).toContain(`class="conclusion">${story.conclusion}</strong>`)
      expect(thread).toContain(`<div class="bubble">${story.ask}</div>`)
      const [question, rest] = thread.split('<div class="reply">')
      const [answer, details] = rest.split('<div class="response-meta">')
      expect(question).toContain(`<time datetime="${story.sentAt}">`)
      expect(question).toContain('data-local="copy-question"')
      const minutes = [4, 3, 2, 4, 3, 2, 5][story.id]
      expect(thread.match(/datetime="\d{4}-/g)).toHaveLength(1)
      expect(answer).not.toContain(story.answeredAt)
      const [status, text] = answer.split('<p>')
      expect(status).toContain(`<time class="reply-duration" datetime="PT${minutes}M">`)
      expect(status).toContain(`Completed in ${minutes} min</time>`)
      expect(text).toContain('class="conclusion"')
      expect(text).not.toContain('<time')
      expect(thread.match(/Completed in /g)).toHaveLength(1)
      expect(thread).not.toContain('Ran for')
      expect(thread.match(/<time /g)).toHaveLength(2)
      const [summary, body] = details.split('</summary>')
      expect(summary).toContain('Steps &amp; sources')
      expect(details).not.toContain('<time')
      expect(summary).not.toContain('copy-answer')
      expect(body.indexOf('data-local="copy-answer"')).toBeGreaterThan(body.indexOf('</details>'))
      expect(details).toContain(sources)
      if (story === stories[0]) expect(first).toContain(thread)
    }
  })
  it('includes MCP choices in the Connectors tab of every example', () => {
    const frame = openingFrame(markup, stories)
    const tabs = frame.split('aria-label="Reference type">')[1].split('</div>')[0]
    expect([...tabs.matchAll(/>([^<]+)<\/button>/g)].map((m) => m[1])).toEqual([
      'Files',
      'Skills',
      'Connectors',
    ])
    for (const { key } of stories) {
      const items = connectorsFor(key)
      expect(items).toContainEqual({ name: 'Google Drive', context: '' })
      expect(items).toContainEqual({ name: expect.any(String), context: 'MCP' })
    }
  })
  it('offers the same reversible controls and one current version in all seven examples', () => {
    const actions = fileTools()
    expect([...actions.matchAll(/href="([^"]+)"/g)].map(([, href]) => href)).toEqual(
      Array(4).fill('{{productEntry}}'),
    )
    for (const story of stories) {
      const { result, sources, entries } = workspaceFiles(story.key)
      for (const expanded of [false, true]) {
        const tools = documentActions(result, expanded)
        expect(tools).toContain('data-local="reference-active"')
        expect(tools).toContain('data-local="history"')
        expect(tools).toContain(' download="')
        expect(tools.includes('data-local="share"')).toEqual(expanded)
        expect(tools.includes('data-mode="source"')).toEqual(Boolean(result.web))
        expect(tools).not.toContain('Opens in Noumi')
      }
      for (const source of sources)
        expect(documentActions(entries.get(source.id))).not.toContain('data-local="history"')
      const panel = versionContent(story, result)
      expect(panel).toContain('data-local="original"')
      expect(panel).toContain('data-local="close-history"')
      expect(panel).toContain(story.answeredAt)
      expect(panel).toContain(story.topic)
    }
  })
  it('opens on File and exposes the other three Artifacts tabs', () => {
    const frame = openingFrame(markup, stories)
    expect(
      [...frame.matchAll(/id="area-([a-z]+)" role="tab" aria-label="([^"]+)"/g)].map((m) => m[2]),
    ).toEqual(['File', 'Light System', 'Scheduled Task', 'Capability'])
    expect(frame).toContain('aria-controls="panel-file" aria-selected="true"')
    expect(frame).not.toMatch(/app\.noumi\.ai\/spaces\/(?!@me\/)/)
    expect(frame).toContain('aria-label="Send message"')
    expect(frame).not.toContain('Opens in Noumi')
    expect(frame).toContain('id="examplePrompt" role="textbox" contenteditable="plaintext-only"')
    expect(frame).toContain('id="quickReferences"')
    expect(frame).toContain('id="collapsedRail"')
    expect(frame).toContain('id="modelChoice" class="model"')
    expect(frame).toContain('aria-controls="modelOptions"')
    expect(frame).toContain('src="/assets/home/headlands/claude.svg"')
    expect(frame).toContain('<span>' + models.claude[0] + '</span>')
    expect(frame).not.toContain('id="shareLink"')
    expect(frame).not.toContain('selection-tools')
    const tools = frame.split('class="work-tools file-tools">')[1].split('</div>')[0]
    expect(tools.match(/href="{{productEntry}}"/g)).toHaveLength(4)
    expect(tools).not.toContain('data-local')
    expect(files.prototype.url).toBe('/assets/home/project-examples/web/projecthub.html')
    expect(files.roi.url).toBe('/assets/home/preview-documents/astervale-roi.html')
    expect(files.model.url).toBe('/assets/se-use-cases/files/AsterVale_ROI_Model.xlsx')
    expect(frame).not.toContain('More workspace actions')
    expect(frame).not.toContain('DeepSeek V4.1 Flash')
    expect(frame).toContain('#page=7"')
    expect(catalog.brd.pages[catalog.brd.active ?? 0].label).toBe('Page 7')
  })
  it('uses the same opening tree before and after hydration', () => {
    const frame = openingFrame(markup, stories)
    const state = workspaceFiles(keys[0])
    const project = visibleFiles(state.project)
    expect(frame).toContain(renderFiles(project.items, state.result.id, {}, false, false))
    expect(frame).toContain('Project <span>' + project.count + '</span>')
    expect(frame).toContain('Library <span>' + visibleFiles(state.library).count + '</span>')
    expect(frame).toContain(sourceChips(state, false))
    expect(frame).toContain(stories[0].prompt)
    expect(frame).not.toContain('Start a project in Noumi')
    expect(new Set(stories.map((story) => story.prompt)).size).toBe(keys.length)
    expect(frame).not.toMatch(/\{\{(folders|libraryCount|projectCount)\}\}/)
  })

  for (const story of stories) {
    it('resolves each file, source and follow-up within ' + story.key, () => {
      const w = workspaceFiles(story.key)
      expect(w.result.shelf).toBe('project')
      const seen = new Set()
      for (const shelf of ['project', 'library'] as const) {
        const branch = visibleFiles(w[shelf])
        expect(branch.count).toBeGreaterThan(0)
        const html = renderFiles(branch.items, w.result.id, {})
        expect(html.match(/class="file"/g)?.length).toBe(branch.count)
        expect(html.match(/aria-current="true"/g)?.length || 0).toBe(shelf === 'project' ? 1 : 0)
        for (const entry of w.entries.values()) {
          if (entry.shelf !== shelf) continue
          expect(seen.has(entry.file)).toBe(false)
          seen.add(entry.file)
          expect(visibleFiles(w[shelf], entry.file).count).toBe(1)
          if (entry.href) {
            expect(entry.href).toMatch(
              /^https:\/\/app\.noumi\.ai\/light-systems\/[^/]+\/#\/(project-detail|progress-sharing)\//,
            )
            expect(catalog[entry.id]).toBeUndefined()
            expect(entry.url).toBeUndefined()
            expect(visibleFiles(w[shelf], entry.file, true).count).toBe(0)
          } else {
            const doc = catalog[entry.id]
            expect(doc.pages[entry.start ?? doc.active ?? 0]).toBeDefined()
            for (const p of doc.pages) {
              expect(p.lines?.join(' ') ?? '').not.toMatch(/\[Source:|\b\S+\.md\b/i)
              if (!p.related) continue
              const links = p.related.filter(([id]) => w.entries.has(id))
              expect(links.length).toBeGreaterThan(0)
              for (const [id, at, title] of links) {
                expect(catalog[id].pages[Number(at)]).toBeDefined()
                expect(title).not.toMatch(/\.(?:md|pdf|docx|xlsx)\b/)
              }
            }
            const media = doc.pages.flatMap((p) => {
              const candidates = p.previewSet?.split(',').map((item) => item.trim().split(' ')[0]) ?? []
              if (candidates.length) expect(candidates).toContain(p.image)
              return [p.image, p.thumbnail, ...candidates]
            })
            for (const path of [entry.url, ...media].filter(Boolean)) {
              expect(path).toMatch(/^\/assets\//)
              expect(existsSync(join(process.cwd(), 'public', path)), path).toBe(true)
            }
          }
        }
      }
      expect(seen.size).toBe(w.entries.size)
      const inputs: string[] = w.groups.flatMap((group) => group.files)
      expect(new Set(inputs).size).toBe(inputs.length)
      expect(inputs).not.toContain(w.result.id)
      expect(w.sources).toHaveLength(2)
      const chips = sourceChips(w)
      expect(chips.match(/data-source=/g)).toHaveLength(2)
      expect(chips).toContain(
        '<span class="source-count">+' + (w.sourceCount - w.sources.length) + '</span>',
      )
      expect(chips).not.toMatch(
        /more-sources|sourcePanel|win.loss|transcript|go.no.go|acceptance.guidelines|clause.review/i,
      )
      expect(chips.match(/<button /g)).toHaveLength(2)
      for (const id of inputs) {
        expect(w.entries.get(id)?.href).toBeUndefined()
        expect(catalog[id].pages.length).toBeGreaterThan(0)
      }
      for (const source of w.sources) {
        expect(chips).toContain('data-source="' + source.id + '"')
        const item = w.entries.get(source.id)
        const tab = docTab(item, false, source.label)
        expect(tab).toContain('data-local="close-tab"')
        expect(tab).toContain(
          'aria-label="' + item.label.replaceAll('&', '&amp;') + '.' + item.ext + '"',
        )
        expect(tab).toContain('<span class="doc-short">' + source.label + '</span>')
        expect(inputs).toContain(source.id)
        expect(w.entries.has(source.id)).toBe(true)
        expect(catalog[source.id].pages.length).toBeGreaterThan(0)
      }
      for (const answer of story.answers) {
        const target = 'file' in answer && answer.file ? w.entries.get(answer.file) : w.result
        expect(catalog[target.id].pages[answer.page ?? 0]).toBeDefined()
      }
    })
  }
  // Rebuild the evidence chain from the library archive in tests only. No
  // filenames from inaccessible bid or contract reviews go to the client.
  it.each([
    ['requirements', 'H01'],
    ['matrix', 'P01'],
    ['proposals', 'P06'],
    ['slides', 'P11'],
  ])('matches %s citations to unique direct and upstream inputs', (key, recordId) => {
    const archive = records.find(({ id }) => id === recordId)!
    const earlier = new Map<string, string[]>()
    for (const record of records) {
      if (record.id === recordId) break
      for (const file of record.files) earlier.set(file.label, record.inputs)
    }
    const direct = new Set(archive.inputs)
    const upstream = new Set<string>()
    const visit = (file: string) => {
      for (const name of earlier.get(file) ?? []) {
        if (direct.has(name) || upstream.has(name)) continue
        upstream.add(name)
        visit(name)
      }
    }
    direct.forEach(visit)
    const workspace = workspaceFiles(key)
    const names: Record<string, string> = {
      workload: 'AsterVale_Opportunity_Brief.md',
      agenda: 'AsterVale_Evaluation_Meeting_Agenda_and_Talk_Track_v1.1.docx',
      matrix: 'AsterVale_Requirements_Matrix_Case01_Initial.xlsx',
    }
    expect(workspace.sourceCount).toBe(direct.size + upstream.size)
    for (const [index, group] of workspace.groups.entries()) {
      const expected = index === 0 ? direct : upstream
      const visible = new Set(
        group.files.map((id: string) => names[id] ?? workspace.entries.get(id).file),
      )
      for (const name of visible) expect(expected.has(String(name)), String(name)).toBe(true)
      expect(group.omitted).toBe(expected.size - visible.size)
    }
  })
  it('opens the deployment topology and keeps the three-page client proposal available', () => {
    const state = workspaceFiles('proposals')
    expect(state.result.id).toBe('proposal')
    expect(state.result.url).toBe('/assets/home/project-files/astervale-proposal.docx')
    expect(state.entries.get('solution').url).toBe('/assets/home/preview-documents/astervale-solution-proposal.docx')
    expect(catalog.solution.pages.map((p) => p.label)).toEqual([
      'Solution', 'Pilot plan', 'Pricing',
    ])
    expect(catalog.proposal.pages.map((p) => p.label)).toEqual(['Page 16', 'Page 19'])
    expect(documents.proposal.pageCount).toBe(23)
    expect(existsSync(join(process.cwd(), 'public', documents.proposal.readerUrl))).toBe(true)
    expect(documents.solution.pages.map((page) => page.number)).toEqual([1, 2, 3])
    expect(documents.proposal.pages[0].image).toBe('/assets/home/headlands/proposal16.webp')
    expect(documents.proposal.pages[0]).toHaveProperty('access')
    const story = stories.find(({ key }) => key === 'proposals')!
    expect(story.answers[0].page).toBe(1)
    expect(story.answers[1]).toMatchObject({ file: 'qa', page: 0 })
  })
  it('shows selected CRM pages with original page numbers and retains the complete PDF', () => {
    const state = workspaceFiles('requirements')
    expect(state.result.url).toBe('/assets/home/preview-documents/crm-requirements.pdf')
    expect(documents.brd.pageCount).toBe(14)
    expect(catalog.brd.active).toBe(0)
    const numbers = [7, 11, 14]
    expect(catalog.brd.pages.map((p) => p.label)).toEqual(numbers.map((n) => 'Page ' + n))
    for (const [i, entry] of catalog.brd.pages.entries())
      expect(entry.image).toBe('/assets/home/headlands/crm-page-' + numbers[i] + '.webp')
    const first = openingFrame(markup, stories)
    expect(first).toContain('Page 7 of 14')
    expect(first).toContain('Page 7 · Sales process and gaps')
  })
  it('keeps a short preview of the evaluation deck and all ten slides in the reader', () => {
    expect(documents.slides.pages).toHaveLength(10)
    expect(documents.slides.preview.map((i) => documents.slides.pages[i].label)).toEqual([
      'Slide 3', 'Slide 4', 'Slide 8', 'Slide 9',
    ])
    expect(documents.slides.preview).toContain(documents.slides.active)
  })
  it('connects every completion message to a real page or source in the current project', () => {
    for (const story of stories) {
      const workspace = workspaceFiles(story.key)
      const { file, page, text } = story.reference
      expect(story.reply).toContain(text)
      expect(workspace.entries.has(file)).toBe(true)
      expect(catalog[file].pages[page]).toBeDefined()
      const thread = conversation(story, '')
      expect(thread).toContain('data-source="' + file + '" data-source-page="' + page + '"')
      expect(story.steps.length).toBeGreaterThan(1)
      expect(story.prompt).not.toBe(story.ask)
      expect(new Set(story.choices.map((choice) => choice[0])).size).toBe(2)
    }
    expect(stories[0].conclusion).toContain('CRM requirements')
    expect(stories[1].conclusion).toContain('Proposal v1.1')
    expect(stories[2].reply).toContain('sales director')
    expect(stories[4].reply).toContain('AV-056')
    expect(stories[5].reply).toContain('$0 in cash savings')
  })
  it('keeps first-person wording out of the seven demo replies and follow-ups', () => {
    const firstPerson = /\b(?:I|me|my|mine|myself|we|us|our|ours|ourselves)\b/i
    for (const story of stories) {
      const replies = [
        story.conclusion,
        story.reply,
        ...story.steps,
        ...story.answers.map(({ reply }) => reply),
      ]
      for (const text of replies) {
        // Ignore user story IDs such as US-010.
        expect(text.replace(/\bUS-\d+\b/g, ''), story.key).not.toMatch(firstPerson)
      }
    }
  })
  it('keeps the priced support clause available in the bid checklist', () => {
    const w = workspaceFiles('proposals')
    expect(w.entries.get('answers').start).toBe(2)
    const page = documents.answers.pages[2]
    expect(page.highlight).toBe('AV-050')
    const row = page.data.find((r) => r[1] === 'AV-050')!
    expect(row[0]).toBe(55)
    expect(row[7]).toContain('4,800')
    expect(row[7]).toContain('one-hour initial response')
    expect(row[8]).toContain('§2.50')
    expect(row[8]).toContain('Q25')
    expect(row[8]).toContain('AV-Q-2026-041')
    for (const expanded of [false, true]) {
      expect(spreadsheet(page, expanded)).toContain('class="found"')
    }
    expect(documents.solution.pages.map((page) => page.project)).toEqual(['solution', 'solution', 'solution'])
  })
  it('makes only the approved files available as interactive previews', () => {
    const excluded: Record<string, string[]> = {
      requirements: ['minutes', 'decisionTable', 'swimlane', 'prototype'],
      diagrams: ['spec', 'prototype', 'rfp'],
      prototypes: ['alex', 'brd', 'minutes', 'rfp'],
      matrix: ['qa', 'answers', 'tracker', 'proposal', 'quote', 'slides', 'model', 'roi'],
      proposals: ['agenda', 'slides', 'model', 'roi'],
      slides: ['roi', 'buyerQuestions', 'tracker', 'proposal', 'rfp', 'qa'],
      roi: ['slides', 'proposal', 'rfp', 'matrix', 'qa', 'rollout', 'agenda'],
    }
    const used = new Set<string>()
    for (const key of keys) {
      const w = workspaceFiles(key)
      for (const id of excluded[key]) expect(w.entries.has(id)).toBe(false)
      for (const entry of w.entries.values()) {
        used.add(entry.id)
        expect(entry.file).not.toMatch(
          /win.loss|transcript|go.no.go|acceptance.guidelines|clause.review|bosch/i,
        )
        if (
          [
            'david',
            'handover',
            'workload',
            'agenda',
            'tracker',
            'minutes',
            'quote',
            'actionPlan',
          ].includes(entry.id)
        )
          expect(entry.url).toBeUndefined()
      }
    }
    expect([...used].sort()).toEqual(Object.keys(files).sort())
  })
  it('counts matching descendants and keeps searches isolated', () => {
    const w = workspaceFiles('requirements')
    expect(visibleFiles(w.project, 'Interviews').count).toBe(7)
    expect(visibleFiles(w.project, 'david park').count).toBe(1)
    expect(visibleFiles(w.library, 'David').count).toBe(0)
    expect(visibleFiles(workspaceFiles('prototypes').project, 'David').count).toBe(0)
    expect(catalog.matrix.pages[1].data).toHaveLength(77)
  })
  it('shares the AsterVale inventory across stages and keeps archived rows non-interactive', () => {
    const first = workspaceFiles('requirements')
    expect(first.project[0].initial).toBe(true)
    for (const key of keys) {
      const state = workspaceFiles(key)
      const project = visibleFiles(state.project)
      const library = visibleFiles(state.library)
      const sizes = (items: { count: number }[]) =>
        items.map((folder) => folder.count).sort((a, b) => a - b)
      expect(project.count).toBe(key === 'proposals' ? 38 : 37)
      expect(library.count).toBe(42)
      expect(sizes(project.items)).toEqual([2, 3, 4, 6, 7, key === 'proposals' ? 16 : 15])
      expect(sizes(library.items)).toEqual([8, 11, 23])
      for (const tree of [state.project, state.library]) {
        const full = renderFiles(visibleFiles(tree).items, state.result.id, {})
        const available = visibleFiles(tree, '', true)
        expect(full).toContain('aria-disabled="true"')
        expect(full.match(/data-file=/g)?.length).toBe(available.count)
        expect(renderFiles(available.items, state.result.id, {})).not.toContain(
          'aria-disabled="true"',
        )
      }
    }
  })
  it('keeps the two live ProjectHub links distinct', () => {
    const proto = workspaceFiles('prototypes')
    const protoView = renderFiles(visibleFiles(proto.project).items, proto.result.id, {})
    expect(protoView).toContain('/#/project-detail/p3')
    expect(protoView).toContain('/#/progress-sharing/l1')
    expect(visibleFiles(proto.project, '', true).count).toBe(5)
    expect(visibleFiles(proto.library, 'Client review').count).toBe(2)
  })
  it('opens the same ProjectHub route at each viewport size', () => {
    const details = files.chenxi.href
    const client = files.hengchang.href
    const responsive = '/assets/home/project-examples/web/projecthub.html?view=responsive'
    expect(demoDestination(details, false)).toBe(details)
    expect(demoDestination(details, true)).toBe(responsive + '#/project-detail/p3')
    expect(
      demoDestination(details.replace('#/project-detail/p3', '#/project-dashboard'), true),
    ).toBe(responsive + '#/project-dashboard')
    expect(demoDestination(client, false)).toBe(client)
    expect(demoDestination(client, true)).toBe(client)
    const webDetails = details.replace('app.noumi.ai', 'www.noumi.ai')
    const webClient = client.replace('app.noumi.ai', 'www.noumi.ai')
    expect(demoDestination(webDetails, false)).toBe(details)
    expect(demoDestination(webDetails, true)).toBe(responsive + '#/project-detail/p3')
    expect(demoDestination(webClient, true)).toBe(client)
    expect(demoDestination(webClient, false)).toBe(client)
    const other = 'https://www.noumi.ai/light-systems/sample/#/project-dashboard'
    expect(demoDestination(other, true)).toBe(other)
    expect(demoDestination('/assets/brief.html', true)).toBe('/assets/brief.html')
  })
  it('reads the seven editable demo models and rejects invalid replacements', () => {
    expect(modelOptions(models)?.map((m: { provider: string }) => m.provider)).toEqual([
      'claude', 'claude', 'gemini', 'gemini', 'gpt', 'gpt', 'deepseek',
    ])
    expect(modelOptions({ ...models, claude: ['Example', models.claude[1]] })?.[0].name).toBe('Example')
    for (const deepseek of [[], [''], ['X', 'Y'], ['<svg>'], [null], [models.gpt[0]]])
      expect(modelOptions({ ...models, deepseek })).toBeNull()
  })

  it('keeps worked examples with their own project and preserves the original templates', () => {
    const { milestones, workflow, status } = documents
    const schedule = milestones.examplesByTopic.prototypes
    expect(schedule.data.map((r) => r[1])).toEqual(status.pages[0].data.map((r) => r[1]))
    expect(schedule.data.filter((r) => r.includes('Overdue'))).toHaveLength(2)
    expect(workflow.examplesByTopic.prototypes.data.length).toBeGreaterThan(7)
    expect(JSON.stringify(workflow.examplesByTopic.prototypes)).not.toContain('CRM')
    expect(JSON.stringify(milestones.pages[0])).toContain('AsterVale')
    for (const template of [milestones, workflow, documents.response, documents.agendaTemplate]) {
      expect(template.pages.map((p) => p.label)).toEqual(['Worked example', 'Template'])
    }
  })

  it('preserves the original row numbers, years and pilot checks in both ROI views', () => {
    const pages = documents.model.pages
    expect(pages.map((page) => page.label)).toEqual(['ROI', 'Benefits', 'Checks'])
    for (const expanded of [false, true]) {
      const [roi, benefits, checks] = pages.map((page) => {
        const markup = spreadsheet(page, expanded)
        expect(markup).toContain('class="finance-sheet"')
        expect(markup).not.toContain('worksheet-analysis')
        const rows = [...markup.matchAll(/<small>(\d+)<\/small>/g)].map((m) => Number(m[1]))
        expect(rows).toEqual(page.data.map((row) => row[0]))
        return markup
      })
      for (const year of ['Year 1', 'Year 2', 'Year 3']) expect(roi).toContain(year)
      expect(roi).toContain('30.3%')
      expect(roi.match(/class="[^"]*\bhighlighted\b[^"]*"/g)).toHaveLength(2)
      expect(benefits.match(/class="[^"]*\bhighlighted\b[^"]*"/g)).toHaveLength(1)
      expect(checks).not.toContain('class="highlighted"')
      expect(roi).toContain('Cash savings')
      expect(roi).toContain('No reduction in staffing or paid expenses is assumed.')
      expect(checks.indexOf('>Status</th>')).toBeLessThan(checks.indexOf('>Reference</th>'))
      expect(roi.includes('How to read the figures')).toBe(expanded)
      expect(benefits).toContain('$83,966')
      expect(checks).toContain('What to measure in the pilot')
    }
  })

  it('keeps source addresses and evidence when expanding the requirements matrix', () => {
    const matrix = catalog.matrix.pages[1]
    const compact = spreadsheet(matrix, false)
    const full = spreadsheet(matrix, true)
    expect(matrix.data).toHaveLength(77)
    expect(compact).toContain('AV-056')
    expect(compact).toContain('CAP-044')
    expect(compact).toContain('Priority')
    expect(compact).not.toContain('Evidence or limitation')
    expect(full).toContain('Evidence or limitation')
    expect(full.match(/<th scope="row">/g)).toHaveLength(77)
  })

  it('keeps the Evidence tab consistent with the mandatory matrix rows', () => {
    const [gaps, matrix, evidence] = catalog.matrix.pages
    expect(gaps.data).toHaveLength(10)
    const priority = matrix.columns!.indexOf('D') + 1
    const id = matrix.columns!.indexOf('B') + 1
    const must = matrix.data!.filter((row) => row[priority] === 'Must')
    expect(must).toHaveLength(37)
    expect(evidence.data!.map((r) => r[1]).sort()).toEqual(must.map((r) => r[id]).sort())
    expect(evidence.data!.slice(0, 2).map((r) => r[1])).toEqual(['AV-049', 'AV-051'])
  })
  it('opens only the meeting and pilot excerpts in later stages', () => {
    const pitch = workspaceFiles('slides')
    for (const [id, expected] of [
      ['rollout', ['Section 4.3', 'Section 4.1']],
      ['pilotRfp', ['Section 7']],
      ['pilotQa', ['Page 5']],
    ] as const) {
      expect(pitch.entries.get(id).url).toBeUndefined()
      expect(catalog[id].pages.map((page) => page.label)).toEqual(expected)
    }
    expect(workspaceFiles('roi').entries.get('pilotQa').url).toBeUndefined()
    expect(workspaceFiles('proposals').entries.get('proposal').url).toMatch(/\.docx$/)
  })
})
