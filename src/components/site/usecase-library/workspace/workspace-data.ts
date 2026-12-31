import { caseCompanions } from '@/lib/site/usecase-companions'
import {
  USECASE_CATALOG,
  type ExampleFile,
  type LibraryExample,
} from '@/lib/site/usecase-library-examples'
import { exampleConnectors, exampleMemory } from '../case-replay'
import sourcePaths from '../case-source-paths.json'
import homeContent from '../../official/home-usecases/content.json'
import playbook from '../../official/use-cases/content.json'
import { outputFormat } from './FileIcon'
import baWorkspace from './ba-workspace-tree.json'
import asterValeWorkspace from './tree.json'

type Folder = { name: string; children: FileNode[] }
export type FileNode = string | Folder
export type FileLocation = 'mine' | 'shared'
type FileTree = Record<FileLocation, FileNode[]>

type Preview = ExampleFile['previews'][number] & {
  full_src?: string
  width?: number
  height?: number
  page: number
}
export type WorkspaceOutput = Omit<ExampleFile, 'filename' | 'format' | 'previews' | 'preview'> & {
  filename: string
  format: string
  previews: Preview[]
}

type HomeCase = {
  id: string
  inputAttachments?: { name: { en: string } }[]
  artifacts?: { name: { en: string }; files: { name: { en: string } }[] }[]
}
const homeCases = homeContent.categories.flatMap<HomeCase>((category) => category.cases)
const folders = sourcePaths as Record<string, string[]>
// The published demo uses short names for these two archived files.
const baInputAliases: Record<string, string> = {
  '05 Report Document/LangHub-CRM-Business-Requirements-Document.docx': 'LangHub-CRM-BRD.docx',
  '04 Requirements Document Drafting/Template_Noumi_CRM_Project_Blueprint.docx':
    'Template_Blueprint.docx',
}

function outputFolder(example: LibraryExample) {
  if (example.source.outputFolder) return example.source.outputFolder
  if (example.source.playbook === 1) return 'RFP Analysis'
  if (example.source.playbook === 2) return 'Contract_Review'
  return example.name
}
const attachmentAliases: Record<string, string> = {
  'Reference Image.jpg': 'noumi-crm-reference.jpg',
}
const reviewCaptions: Partial<Record<string, Record<string, string>>> = {
  'rfp-compliance-matrix': {
    'Initial analysis (excerpt)': 'Each RFP row ties product fit to evidence',
    'Proposed questions Q-01 to Q-12': 'Six buyer questions and six contract terms remain open',
    'Question structure & clarifications': 'Buyer replies clarify the scope of the bid',
    'Contract clarification table': 'Contract terms need commercial and legal review',
    'Product gap disclosures': 'A product gap still needs disclosure',
  },
  'solution-proposal': {
    'Supporting visual: secure on-premises network topology':
      'Check network boundaries before confirming scope',
    'Support & pricing table': 'Check support costs against the quote',
    'Requirements & supplier responses': 'Keep buyer IDs with supplier responses',
    'Supplier response instructions': 'Use the buyer’s required response format',
    'Draft response locations & actions (excerpt)': 'Each requirement points to a draft section',
    'Open follow-up after Q&A and response draft': 'Open actions still need a reviewer',
  },
  'ai-architecture-diagram-generator': {
    'Product architecture diagram': 'Product layers show how services interact',
    'On-premises deployment network topology diagram':
      'Network zones show where traffic crosses boundaries',
    'Backup and recovery architecture diagram': 'Check backup access as well as timing',
  },
  'change-impact-analysis': {
    'Impact analysis summary': 'Trace the approval change across six files',
    'Affected requirements and traceability detail': 'Check for conflicting approvers',
  },
  'sales-presentation': {
    'Evaluation decision brief': 'Decide whether to proceed to a pilot',
    'Customer goals and proposed scope': 'Match the proposed scope to buyer goals',
    'Monthly workload baseline': 'Use monthly workload as the baseline',
    'Two workflows for the evaluation': 'Test both workflows against buyer goals',
    'Saved preferences and approved documents': 'Check which documents are approved',
    'Singapore data handling and read-only access': 'Check Singapore data and read-only access',
    'Product gaps and open contract clauses': 'Review gaps and open contract terms',
    'First-year economics and assumptions': 'Year-one figures are projections',
    'Pilot acceptance criteria': 'Agree on pilot criteria before launch',
    'Decisions and next steps': 'Assign the outstanding decisions',
  },
}

const previewCaptions: Record<string, string> = {
  'Initial analysis (excerpt)': 'Excel rows show buyer requirements, product fit, and evidence',
  'Proposed questions Q-01 to Q-12':
    'Twelve open items cover buyer clarifications and contract terms',
  'Question structure & clarifications': 'Buyer questions clarify the scope of the AsterVale RFP',
  'Contract clarification table': 'Contract terms go to commercial and legal reviewers',
  'Product gap disclosures': 'Product gaps are recorded separately from buyer questions',
}

function normalizeFilename(name: string) {
  return name.toLowerCase().replaceAll(/[\s_-]/g, '')
}

function alignArchiveNames(
  nodes: FileNode[],
  inputNames: Map<string, string>,
  parent = '',
): FileNode[] {
  return nodes.map((node) => {
    if (typeof node !== 'string') {
      return {
        ...node,
        children: alignArchiveNames(node.children, inputNames, parent + node.name + '/'),
      }
    }
    const archivedName = baInputAliases[parent + node] ?? node
    return inputNames.get(normalizeFilename(archivedName)) ?? archivedName
  })
}

function hasFile(nodes: FileNode[], filename: string): boolean {
  return nodes.some((node) =>
    typeof node === 'string' ? node === filename : hasFile(node.children, filename),
  )
}

function addFile(nodes: FileNode[], folders: string[], filename: string) {
  const [name, ...parent] = folders
  if (!name) {
    if (!nodes.includes(filename)) nodes.push(filename)
    return
  }
  let folder = nodes.find((node): node is Folder => typeof node !== 'string' && node.name === name)
  if (!folder) {
    folder = { name, children: [] }
    nodes.push(folder)
  }
  addFile(folder.children, parent, filename)
}

function omitOutputs(nodes: FileNode[], outputs: Set<string>): FileNode[] {
  return nodes.flatMap((node): FileNode[] => {
    if (typeof node === 'string') return outputs.has(node) ? [] : [node]
    const children = omitOutputs(node.children, outputs)
    return children.length ? [{ ...node, children }] : []
  })
}

function reviewedRfpPreview(src: string) {
  return src.startsWith('/assets/se-use-cases/assets/previews/')
    ? src.replace(/\.(png|jpe?g)$/i, '.webp')
    : src
}

export function caseWorkspaceData(example: LibraryExample, availableSourceSlugs: string[]) {
  const playbookCase = playbook.cases.find(({ id }) => id === example.source.playbook)
  const homeCase = homeCases.find(({ id }) => id === example.source.home)
  const rfp = playbookCase?.id === 1
  const project = example.source.project ?? (playbookCase ? 'AsterVale' : 'Use Cases')
  const title = rfp ? outputFolder(example) : example.name
  const inputNames = new Map(example.inputs.map((name) => [normalizeFilename(name), name]))
  const asterVale = project === 'AsterVale'
  const tree: FileTree = asterVale
    ? structuredClone(asterValeWorkspace)
    : {
        mine:
          example.source.project || homeCase?.id === 'usecase-gallery-website'
            ? []
            : alignArchiveNames(baWorkspace, inputNames),
        shared: [],
      }

  const uploadedNames = new Set(
    homeCase?.inputAttachments?.map(({ name }) =>
      normalizeFilename(attachmentAliases[name.en] ?? name.en),
    ),
  )
  if (rfp) uploadedNames.add(normalizeFilename('AsterVale_RFP.docx'))
  const attachments = example.inputs.filter((name) => uploadedNames.has(normalizeFilename(name)))

  const uploads = attachments.filter((name) => !hasFile(tree.mine, name))
  if (uploads.length) tree.mine.unshift({ name: 'Uploads', children: uploads })

  for (const group of homeCase?.artifacts ?? []) {
    for (const file of group.files) {
      const name = inputNames.get(normalizeFilename(file.name.en)) ?? file.name.en
      if (!hasFile(tree.mine, name)) addFile(tree.mine, [group.name.en], name)
    }
  }

  if (asterVale) {
    for (const related of USECASE_CATALOG) {
      if (!related.source.playbook) continue
      for (const file of related.files) {
        const name = file.filename ?? file.label
        if (!hasFile(tree.mine, name)) {
          addFile(tree.mine, [project, '03_Deliverables', outputFolder(related)], name)
        }
      }
    }
  }

  // The two reviews happen after the evaluation meeting. File their shared working
  // papers in the existing project, without backdating them into the earlier replays.
  if (asterVale && !playbookCase) {
    addFile(tree.mine, [project, '02_Opportunity'], 'AsterVale_Willow_Estimate.xlsx')
    addFile(tree.mine, [project, '03_Meetings'], 'AsterVale_Willow_Discovery_Notes.docx')
    addFile(tree.mine, [project, '03_Meetings'], 'AsterVale_Control_Owner_Notes.md')
    addFile(
      tree.mine,
      [project, '03_Deliverables', 'RFP_Response'],
      'AsterVale_Security_Questionnaire_v1.0.xlsx',
    )
  }

  const sources = example.inputs.filter((name) => !attachments.includes(name))
  for (const name of sources) {
    if (hasFile(tree.mine, name) || hasFile(tree.shared, name)) continue
    if (!asterVale) {
      const folder = example.source.project ? example.groups?.[0]?.name : undefined
      addFile(tree.mine, [folder ?? 'Project files'], name)
      continue
    }
    const path = folders[name]
    const inProject = path ? path[0]?.startsWith('04 ') : name.startsWith('AsterVale_')
    if (inProject) addFile(tree.mine, path?.slice(1) ?? [project, 'Project files'], name)
    else addFile(tree.shared, path ?? ['Library files'], name)
  }

  const files: WorkspaceOutput[] = example.files.map((file) => {
    const original = playbookCase?.data.outputs.find(({ download }) => download === file.url)
    const previews =
      file.previews.length > 0
        ? file.previews
        : file.preview
          ? [{ src: file.preview, caption: file.caption || file.label }]
          : []
    return {
      label: file.label,
      filename: file.filename ?? file.label,
      format: outputFormat(file),
      kind: file.kind,
      url: file.url,
      caption: file.caption,
      previews: previews.map((page, index) => {
        const reviewed = original?.preview_pages?.find(({ src }) => src === page.src)
        return {
          ...page,
          ...(reviewed && {
            width: reviewed.width,
            height: reviewed.height,
            full_src: 'full_src' in reviewed ? reviewed.full_src : undefined,
          }),
          ...(page.src.includes('/evaluation/new-slide-') && { width: 1040, height: 585 }),
          src: rfp ? reviewedRfpPreview(page.src) : page.src,
          caption:
            reviewCaptions[example.publicSlug]?.[page.caption] ??
            (rfp ? (previewCaptions[page.caption] ?? page.caption) : page.caption),
          page: ('page' in page ? page.page : undefined) ?? index + 1,
        }
      }),
    }
  })
  // A reviewed input stays in the tree throughout playback. It is available for
  // side-by-side inspection at the end, but it is not a newly generated file.
  const originals = files.filter((file) => sources.includes(file.filename))
  const outputs = files.filter((file) => !originals.includes(file))
  // Keep the first rendered preview paired with the first visible artifact card.
  outputs.sort((a, b) => Number(b.previews.length > 0) - Number(a.previews.length > 0))
  const completedTree = structuredClone(tree)
  const outputPath = asterVale
    ? [project, '03_Deliverables', outputFolder(example)]
    : [example.source.notes ? 'Replies' : 'Deliverables']
  // During a two-turn review the initial result exists before the owner requests changes.
  const draftTree = example.followUp ? structuredClone(tree) : null
  if (draftTree && outputs[0]) addFile(draftTree.mine, outputPath, outputs[0].filename)
  for (const { filename } of outputs) {
    if (!hasFile(completedTree.mine, filename)) addFile(completedTree.mine, outputPath, filename)
  }
  tree.mine = omitOutputs(tree.mine, new Set(outputs.map(({ filename }) => filename)))

  const sourcesByScope: Record<FileLocation, string[]> = { mine: [], shared: [] }
  for (const name of sources) {
    const scope = hasFile(tree.mine, name) ? 'mine' : 'shared'
    sourcesByScope[scope].push(name)
  }

  const memory = exampleMemory(example)
  return {
    project,
    title,
    caseId: example.source.playbook,
    tree,
    draftTree,
    completedTree,
    notes: example.source.notes,
    followUp: example.followUp,
    inputs: example.inputs,
    sources,
    sourcesByScope,
    attachments,
    connectors: exampleConnectors(example),
    memory: memory
      ? {
          ...memory,
          source:
            memory.source && availableSourceSlugs.includes(memory.source)
              ? memory.source
              : undefined,
        }
      : null,
    prompt: rfp ? playbookCase.data.prompt : example.prompt,
    promptHighlights: playbookCase?.data.prompt_highlights ?? example.promptHighlights ?? [],
    result: example.result,
    resultHighlights: rfp
      ? ['77 requirements', '12 customer questions (Q-01 to Q-12)']
      : (example.resultHighlights ?? []),
    duration: example.duration,
    supporting: caseCompanions(example).map(
      (file): WorkspaceOutput => ({
        ...file,
        filename: file.filename ?? file.label,
        format: outputFormat(file),
        caption: file.caption ? 'Supporting file · ' + file.caption : 'Supporting file',
        previews: file.previews.map((page, index) => ({ ...page, page: page.page ?? index + 1 })),
      }),
    ),
    originals,
    outputs,
  }
}

export type WorkspaceExample = ReturnType<typeof caseWorkspaceData>
