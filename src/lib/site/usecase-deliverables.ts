const filesPath = '/assets/usecases-gallery/assets/files/case-deliverables'
const previewsPath = '/assets/usecases-gallery/assets/cases'
const deliveryPath = '/use-cases-library/files'
const brdFile = 'LangHub-CRM-Business-Requirements-Document'

type Deliverable = {
  title: string
  read?: string
  download?: string
}

type CaseDeliverables = {
  caseSlug: string
  caseTitle: string
  title: string
  description: string
  cover: {
    src: string
    alt: string
    width: number
    height: number
  }
  files: Deliverable[]
}

function officeDocument(title: string, filename: string): Deliverable {
  return { title, read: `${filesPath}/${filename}.pdf`, download: `${filesPath}/${filename}.docx` }
}

const deliverables: Record<string, CaseDeliverables> = {
  'requirements-package': {
    caseSlug: 'brd',
    caseTitle: 'BRD case study',
    title: 'Requirements package',
    description:
      'Read the complete LangHub CRM requirements package, from the business and functional requirements to the user stories, process flow, and open questions.',
    cover: {
      src: `${previewsPath}/brd-section-8.webp`,
      alt: 'Section 8 of the BRD, with a proposed workflow and gap analysis',
      width: 1391,
      height: 1800,
    },
    files: [
      officeDocument('Business Requirements Document (BRD)', brdFile),
      officeDocument(
        'Functional Requirements Document (FRD)',
        'LangHub-CRM-Functional-Requirements-Document',
      ),
      officeDocument('User Stories Backlog', 'LangHub-CRM-User-Stories-Backlog'),
      {
        title: 'Lead-to-Contract Process Flow',
        read: `${previewsPath}/BApackage-BPMN.svg`,
        download: `${filesPath}/LangHub-CRM-Lead-to-Contract-Process.drawio`,
      },
      {
        title: 'Requirements Clarification',
        download: `${filesPath}/LangHub-CRM-Requirements-Clarification.md`,
      },
    ],
  },
  'japanese-documents': {
    caseSlug: 'document-translation',
    caseTitle: 'Document translation case study',
    title: 'Documents in Japanese',
    description:
      'Read the complete Japanese translation of the LangHub CRM BRD or download the editable Word file.',
    cover: {
      src: `${previewsPath}/japanese-brd.webp`,
      alt: 'Japanese BRD preview showing the document layout',
      width: 1237,
      height: 1600,
    },
    files: [
      officeDocument('Business Requirements Document (Japanese)', `${brdFile}-JA`),
      {
        title: 'Project Implementation Plan (Japanese)',
        read: `${previewsPath}/translated-excel-jp.jpg`,
      },
    ],
  },
  'german-documents': {
    caseSlug: 'document-translation',
    caseTitle: 'Document translation case study',
    title: 'Documents in German',
    description:
      'Read the German Noumi presentation and the complete German translation of the LangHub CRM BRD.',
    cover: {
      src: `${previewsPath}/german-deck-cover.webp`,
      alt: 'German-language Noumi presentation cover from the example',
      width: 1600,
      height: 900,
    },
    files: [
      {
        title: 'Noumi Product Introduction (German)',
        read: `${filesPath}/Noumi-Product-Introduction-All-German.pdf`,
      },
      officeDocument('Business Requirements Document (German)', `${brdFile}-DE`),
    ],
  },
}

export const deliverablePaths = Object.keys(deliverables).map((slug) => deliveryPath + '/' + slug)

export function getCaseDeliverables(slug: string) {
  return Object.hasOwn(deliverables, slug) ? deliverables[slug] : undefined
}

const replacements: Record<string, string> = {
  t2fhv8sqk7: `${deliveryPath}/requirements-package`,
  zz932yasw3: '/compare-pages/assets/v3-proof/Bosch-account-brief.html',
  w8m7z8hno8: `${deliveryPath}/japanese-documents`,
  yj9af2ftmv: `${deliveryPath}/german-documents`,
}

/** Published CMS guides may still contain the original short links. */
export function restoreCaseDeliverableLinks(markdown: string) {
  return markdown.replace(
    /https:\/\/(?:(?:www|app)\.)?noumi\.ai\/s\/(t2fhv8sqk7|zz932yasw3|w8m7z8hno8|yj9af2ftmv)(?![\w-])/g,
    (_, code: string) => replacements[code],
  )
}
