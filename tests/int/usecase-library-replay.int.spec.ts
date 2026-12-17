import { describe, expect, it } from 'vitest'
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { exampleConnectors, exampleMemory } from '@/components/site/usecase-library/case-replay'
import {
  caseWorkspaceData,
  type FileNode,
} from '@/components/site/usecase-library/workspace/workspace-data'
import { getCaseDeliverables } from '@/lib/site/usecase-deliverables'
import { USECASE_EXAMPLES } from '@/lib/site/usecase-library-examples'

describe('Use Case workspace replay', () => {
  const examples = USECASE_EXAMPLES
  const slugs = examples.map(({ slug }) => slug)
  const filenames = (nodes: FileNode[]): string[] =>
    nodes.flatMap((node) => (typeof node === 'string' ? [node] : filenames(node.children)))

  it('uses the original request, actual input files, and output files for all 28 workspaces', () => {
    expect(examples).toHaveLength(28)
    const deliverablesPrefix = '/use-cases-library/files/'
    for (const example of examples) {
      const workspace = caseWorkspaceData(example, slugs)
      const lookup = [...filenames(workspace.tree.mine), ...filenames(workspace.tree.shared)]
      expect([...workspace.sources, ...workspace.attachments].sort()).toEqual(
        [...example.inputs].sort(),
      )
      for (const input of example.inputs) {
        expect(
          lookup.filter((name) => name === input),
          example.slug + '/' + input,
        ).toHaveLength(1)
      }
      const completed = filenames(workspace.completedTree.mine)
      expect(
        [...completed, ...filenames(workspace.completedTree.shared)].sort(),
        example.slug,
      ).toEqual([...lookup, ...workspace.outputs.map(({ filename }) => filename)].sort())
      if (example.source.playbook) {
        expect(completed, example.slug).toContain('Kickoff_Notes_0912.md')
        expect(completed, example.slug).toContain('AsterVale_Follow-up_Email_Draft.docx')
        expect(filenames(workspace.completedTree.shared), example.slug).toHaveLength(42)
      } else if (example.source.home !== 'usecase-gallery-website') {
        expect(completed, example.slug).toContain('lcrm-schema-20260818.sql')
        expect(completed, example.slug).toContain('Noumi-Product-Introduction-EN.pptx')
        expect(completed, example.slug).toContain('project-dashboard.js')
        expect(completed, example.slug).toContain('sales_orders.csv')
      }
      for (const file of workspace.outputs) {
        expect(completed.filter((name) => file.filename === name)).toHaveLength(1)
        expect(filenames(workspace.tree.mine)).not.toContain(file.filename)
        if (file.url.startsWith(deliverablesPrefix)) {
          expect(file.kind).toBe('link')
          expect(
            getCaseDeliverables(file.url.slice(deliverablesPrefix.length)),
            file.url,
          ).toBeDefined()
        } else if (file.url.startsWith('/')) {
          expect(existsSync(join(process.cwd(), 'public', file.url)), file.url).toBe(true)
        }
        for (const page of file.previews) {
          expect(existsSync(join(process.cwd(), 'public', page.src))).toBe(true)
        }
      }
      expect(
        workspace.outputs.filter(({ kind }) => kind === 'download').map(({ url }) => url),
      ).toEqual(example.files.filter(({ kind }) => kind === 'download').map(({ url }) => url))
      expect(
        workspace.outputs
          .filter(({ kind }) => kind === 'preview')
          .every(({ previews }) => previews.length > 0),
      ).toBe(true)
      expect(workspace.prompt).toBeTruthy()
      expect(workspace.result).toBe(example.result)
    }
  })

  it('keeps the full RFP folders and leaves the uploaded sketch outside workspace retrieval', () => {
    const rfp = caseWorkspaceData(examples.find(({ id }) => id === 'P01')!, slugs)
    expect(filenames(rfp.completedTree.mine)).toEqual(
      expect.arrayContaining([
        'AsterVale_Specifications_Checklist_Response_v1.2_Controlled_Draft.xlsx',
        'AsterVale_Meeting_Transcript.md',
        'AsterVale_Noumi_Customer_Evaluation_Refined.pptx',
      ]),
    )
    expect(filenames(rfp.completedTree.shared)).toHaveLength(42)
    expect(rfp.attachments).toEqual(['AsterVale_RFP.docx'])
    expect(rfp.sources).toHaveLength(6)

    const sketch = caseWorkspaceData(examples.find(({ id }) => id === 'H08')!, slugs)
    expect(sketch.attachments).toEqual(['handdrawing-sketches.jpg'])
    expect(sketch.sources).toEqual([])
    expect(sketch.tree.mine).toContainEqual({
      name: 'Uploads',
      children: ['handdrawing-sketches.jpg'],
    })

    const gallery = caseWorkspaceData(examples.find(({ id }) => id === 'H16')!, slugs)
    expect(gallery.tree.mine).toEqual([{ name: 'Uploads', children: gallery.attachments }])
    expect(gallery.attachments).toHaveLength(6)
  })

  it('shows Gmail and Google Drive on the sourced example and ships their icons', () => {
    const examplesWithConnectors = examples.filter((example) => exampleConnectors(example).length)
    expect(examplesWithConnectors.map(({ slug }) => slug)).toEqual([
      'requirements-document-package',
    ])
    const ids = examples.flatMap((example) =>
      exampleConnectors(example).map(({ id, icon }) => {
        expect(existsSync(join(process.cwd(), 'public', icon))).toBe(true)
        return id
      }),
    )
    expect(ids).toEqual(['gmail', 'google-drive'])
  })

  it('keeps source files and deliverables separate for the CRM review examples', () => {
    const consistency = caseWorkspaceData(examples.find(({ id }) => id === 'H05')!, slugs)
    expect(consistency.sources).toContain('lcrm-schema-20260818.sql')
    expect(filenames(consistency.completedTree.mine)).toContain('crm-project-handover.docx')
    expect(consistency.connectors).toEqual([])
    expect(consistency.outputs).toMatchObject([
      {
        filename: 'LangHub-CRM-Consistency-Review-Report.md',
        format: 'md',
        kind: 'preview',
        previews: [{ src: '/assets/usecases-gallery/assets/cases/consistency-check.png' }],
      },
    ])
    const change = caseWorkspaceData(examples.find(({ id }) => id === 'H06')!, slugs)
    expect(change.sources).toContain('joint-session-contract-approval-clarification-2026-08-20.md')
    expect(change.outputs.map(({ format, previews }) => [format, previews.length])).toEqual([
      ['md', 2],
    ])
    expect(change.sources).not.toContain('lcrm-schema-20260818.sql')
  })

  it('uses the translated document format and groups pages under their real artifact', () => {
    const translation = caseWorkspaceData(examples.find(({ id }) => id === 'H03')!, slugs)
    expect(translation.completedTree.mine).toContainEqual({
      name: '05 Report Document',
      children: [
        'LangHub-CRM-BRD.docx',
        'Noumi-Product-Introduction-EN.pptx',
        'Project Plan Implementation Table.xlsx',
      ],
    })
    expect(translation.attachments).toHaveLength(3)
    expect(translation.sources).toEqual([])
    expect(translation.outputs.map(({ format }) => format)).toEqual([
      'word',
      'ppt',
      'excel',
      'link',
      'link',
    ])
    const blueprint = caseWorkspaceData(examples.find(({ id }) => id === 'H04')!, slugs)
    expect(blueprint.outputs.map(({ format, previews }) => [format, previews.length])).toEqual([
      ['word', 3],
    ])
  })

  it('provides Memory only for the examples with sourced evidence', () => {
    const examplesWithMemory = examples.filter(({ memory }) => memory)
    expect(examplesWithMemory).toHaveLength(6)
    for (const example of examplesWithMemory) {
      const memory = exampleMemory(example)!
      expect(existsSync(join(process.cwd(), 'public', memory.image))).toBe(true)
      if (memory.mode === 'recall') {
        const origin = examples.find(({ slug }) => slug === memory.source)
        expect(origin?.memory?.mode).toBe('record')
      } else {
        expect(memory.mode).toBe('record')
      }
    }
  })
})
