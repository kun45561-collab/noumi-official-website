import type { ExampleFile, LibraryExample } from './usecase-library-examples'

// Keep the source files and replay text from the published case in place.
const companions: Partial<Record<string, ExampleFile[]>> = {
  'ai-flowchart-generator': [
    {
      label: 'Sales request brief',
      filename: 'Sales-request-PRD.docx',
      format: 'word',
      kind: 'download',
      url: '/assets/usecases-gallery/assets/files/case-deliverables/Sales-request-PRD.docx',
      caption: 'Four rules from the text-only example',
      previews: [
        {
          src: '/assets/usecases-gallery/assets/cases/sales-request-prd-page-1.webp',
          caption: 'What happens when scope or ownership is missing?',
          page: 1,
          width: 1800,
          height: 2330,
        },
      ],
    },
    {
      label: 'Editable Mermaid flowchart',
      filename: 'Sales-request-flow.mmd',
      format: 'diagram',
      kind: 'download',
      url: '/assets/usecases-gallery/assets/files/case-deliverables/Sales-request-flow.mmd',
      caption: 'R1 to R4 with the five original connections',
      previews: [
        {
          src: '/assets/usecases-gallery/assets/cases/sales-request-flow-source.webp',
          caption: 'The request returns to Sales when the scope is incomplete',
          page: 1,
          width: 1780,
          height: 998,
        },
      ],
    },
    {
      label: 'Sales handoff diagram',
      filename: 'Sales-request-flow.png',
      format: 'image',
      kind: 'download',
      url: '/assets/usecases-gallery/assets/files/case-deliverables/Sales-request-flow.png',
      caption: 'PNG rendered from the Mermaid example',
      previews: [
        {
          src: '/assets/usecases-gallery/assets/files/case-deliverables/Sales-request-flow.png',
          caption: 'An unassigned request waits at R4 before Delivery can accept it',
          page: 1,
          width: 1972,
          height: 2642,
        },
      ],
    },
  ],
  'change-impact-analysis': [
    {
      label: 'CHG-004 change request',
      filename: 'CHG-004-change-request.docx',
      format: 'word',
      kind: 'download',
      url: '/assets/usecases-gallery/assets/files/case-deliverables/CHG-004-change-request.docx',
      caption: 'Sample request with signature fields',
      previews: [
        {
          src: '/assets/usecases-gallery/assets/cases/chg-004-change-request-page-1.webp',
          caption: 'Legal and the sponsor have separate decisions to make',
          page: 1,
          width: 1800,
          height: 2330,
        },
      ],
    },
    {
      label: 'Six-file version index',
      filename: 'CHG-004-version-index.xlsx',
      format: 'excel',
      kind: 'download',
      url: '/assets/usecases-gallery/assets/files/case-deliverables/CHG-004-version-index.xlsx',
      caption: 'Proposed changes, hours, fees and dates',
      previews: [
        {
          src: '/assets/usecases-gallery/assets/cases/chg-004-version-index-page-1.webp',
          caption: 'Five revisions and one unchanged source record',
          page: 1,
          width: 2680,
          height: 1896,
        },
        {
          src: '/assets/usecases-gallery/assets/cases/chg-004-version-index-page-2.webp',
          caption: 'Change the inputs to recalculate the cost and schedule',
          page: 2,
          width: 2680,
          height: 1896,
        },
      ],
    },
    {
      label: 'Before and after CHG-004',
      filename: 'CHG-004-revision-excerpts.docx',
      format: 'word',
      kind: 'download',
      url: '/assets/usecases-gallery/assets/files/case-deliverables/CHG-004-revision-excerpts.docx',
      caption: 'Proposed edits and acceptance tests',
      previews: [
        {
          src: '/assets/usecases-gallery/assets/cases/chg-004-revision-excerpts-page-1.webp',
          caption: 'Check the same contract with two different approvers',
          page: 1,
          width: 1800,
          height: 2330,
        },
      ],
    },
  ],
  'requirements-traceability-matrix': [
    {
      label: 'CI-001 traceability matrix',
      filename: 'CI-001-traceability.xlsx',
      format: 'excel',
      kind: 'download',
      url: '/assets/usecases-gallery/assets/files/case-deliverables/CI-001-traceability.xlsx',
      caption: 'Nine requirements, a simulated retest and a blank log',
      previews: [
        {
          src: '/assets/usecases-gallery/assets/cases/ci-001-traceability-page-1.webp',
          caption: 'Trace FR-042 through FR-050 to design, terms and tests',
          page: 1,
          width: 2680,
          height: 1896,
        },
        {
          src: '/assets/usecases-gallery/assets/cases/ci-001-traceability-page-2.webp',
          caption: 'TC-042 shows a simulated failure and retest',
          page: 2,
          width: 2680,
          height: 1896,
        },
        {
          src: '/assets/usecases-gallery/assets/cases/ci-001-traceability-page-3.webp',
          caption: 'Record your own evidence and sign-off dates',
          page: 3,
          width: 2680,
          height: 1896,
        },
      ],
    },
  ],
  brd: [
    {
      label: 'Blank BRD template',
      filename: 'Business-requirements-template.docx',
      format: 'word',
      kind: 'download',
      url: '/assets/usecases-gallery/assets/files/case-deliverables/Business-requirements-template.docx',
      caption: 'Fifteen editable sections in Word',
      previews: [
        {
          src: '/assets/usecases-gallery/assets/cases/business-requirements-template-page-1.webp',
          caption: 'Identify the project, sources and goals',
          page: 1,
          width: 1800,
          height: 2330,
        },
        {
          src: '/assets/usecases-gallery/assets/cases/business-requirements-template-page-2.webp',
          caption: 'Define scope, ownership and requirements',
          page: 2,
          width: 1800,
          height: 2330,
        },
        {
          src: '/assets/usecases-gallery/assets/cases/business-requirements-template-page-3.webp',
          caption: 'Record conflicting evidence and the decision owner',
          page: 3,
          width: 1800,
          height: 2330,
        },
        {
          src: '/assets/usecases-gallery/assets/cases/business-requirements-template-page-4.webp',
          caption: 'Trace decisions through to approval',
          page: 4,
          width: 1800,
          height: 2330,
        },
      ],
    },
    {
      label: 'OQ-011 clarification record',
      filename: 'LangHub-CRM-OQ-011.docx',
      format: 'word',
      kind: 'download',
      url: '/assets/usecases-gallery/assets/files/case-deliverables/LangHub-CRM-OQ-011.docx',
      caption: 'A sample decision awaiting confirmation',
      previews: [
        {
          src: '/assets/usecases-gallery/assets/cases/langhub-crm-oq-011-page-1.webp',
          caption: 'Should Sales receive an alert after seven days or fourteen?',
          page: 1,
          width: 1800,
          height: 2330,
        },
      ],
    },
  ],
  'solution-architecture-diagram': [
    {
      label: 'LangHub architecture in SVG',
      filename: 'LangHub-delivery.svg',
      format: 'image',
      kind: 'download',
      url: '/assets/usecases-gallery/assets/files/case-deliverables/LangHub-delivery.svg',
      caption: 'One-page reconstruction of the original diagram',
      previews: [
        {
          src: '/assets/usecases-gallery/assets/files/case-deliverables/LangHub-delivery.svg',
          caption: 'Follow a request from enterprise messaging to a file',
          page: 1,
          width: 1406,
          height: 919,
        },
      ],
    },
    {
      label: 'Editable Mermaid diagram',
      filename: 'LangHub-delivery.mmd',
      format: 'diagram',
      kind: 'download',
      url: '/assets/usecases-gallery/assets/files/case-deliverables/LangHub-delivery.mmd',
      caption: 'Reconstructed nodes and connections',
      previews: [
        {
          src: '/assets/usecases-gallery/assets/cases/langhub-delivery-source.webp',
          caption: 'The source excerpt identifies the routing and delivery nodes',
          page: 1,
          width: 2500,
          height: 1494,
        },
      ],
    },
    {
      label: 'Two excerpts from one case',
      filename: 'LangHub-source-excerpts.docx',
      format: 'word',
      kind: 'download',
      url: '/assets/usecases-gallery/assets/files/case-deliverables/LangHub-source-excerpts.docx',
      caption: 'The published summary and its matching nodes',
      previews: [
        {
          src: '/assets/usecases-gallery/assets/cases/langhub-source-excerpts-page-1.webp',
          caption: 'Match enterprise messaging, routing and file delivery to A1, A2 and B3',
          page: 1,
          width: 1800,
          height: 2330,
        },
      ],
    },
  ],
}

export function caseCompanions(example: LibraryExample) {
  return companions[example.publicSlug] ?? []
}
