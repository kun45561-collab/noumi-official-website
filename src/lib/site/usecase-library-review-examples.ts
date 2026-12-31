import previews from './usecase-review-previews.json'
import { reviewFileLabels } from './usecase-review-labels'
import type { ExampleFile, LibraryExample } from './usecase-library-examples'

// Only lossless crops of the example content are public. The original workspace captures,
// including their account, navigation and chat controls, must never reach the browser.
type Page = ExampleFile['previews'][number]
function excerpt(name: string, width: number, height: number, caption: string): Page {
  return { src: '/assets/usecase-library/' + name + '.webp', width, height, caption }
}

function preview(filename: keyof typeof previews, caption: string): ExampleFile {
  const pages = previews[filename]
  const label = reviewFileLabels[filename]
  return { filename, label, caption, kind: 'preview', url: pages[0].src, previews: pages }
}

export const reviewExamples: LibraryExample[] = [
  {
    id: 'R01',
    slug: 'consulting-proposal-example',
    publicSlug: 'consulting-proposal-example',
    name: 'Consulting proposal example',
    alias: 'AsterVale Willow discovery notes consulting fees estimate scope CSV budget cap',
    category: 'proposals-documents',
    alsoIn: [],
    related: ['P06', 'P09', 'P07'],
    tags: ['Scope', 'Budget'],
    initialViews: 0,
    summary:
      'Compare two quotes for a fictional client. See what stays in scope when the sponsor sets an $8,000 cap.',
    alt: 'Willow draft with six days of consulting at $7,200 and two optional coaching days at $2,400.',
    source: { project: 'AsterVale', outputFolder: 'Proposal' },
    inputs: [
      'Executive_Summary_Template.docx',
      'Mutual_Action_Plan_Template.xlsx',
      'AsterVale_Willow_Estimate.xlsx',
      'AsterVale_Willow_Discovery_Notes.docx',
    ],
    prompt:
      'For AsterVale’s evaluation, draft a Word consulting proposal for our sample client, Willow. Use the branch notes and estimate. The sponsor has $8,000. Keep all six days of core work and show what comes out. Use our summary and action plan templates to explain how the branches can test a CSV handoff without API access and who needs to sign off.',
    promptHighlights: ['Word consulting proposal', '$8,000'],
    result:
      'Dropping two coaching days brings the fee from $9,600 to $7,200, leaving $800 unspent. I proposed a one-week time study to check the reported 12 hours. The CSV test should keep orders 00427 and 427 separate and reject a duplicate and a row with no quantity. Willow’s sponsor still needs to sign off on the scope and fee.',
    resultHighlights: ['$7,200', '$800'],
    duration: '',
    files: [
      preview('AsterVale_Willow_Consulting_Proposal.docx', 'Six-day scope, CSV test and sign-off'),
    ],
    evidence: {
      title: 'See the original quote and budget revision',
      description:
        'AsterVale uses Willow as a sample client in its workspace evaluation. The Word proposal builds on these two excerpts from the original test.',
      pages: [
        excerpt('willow', 734, 369, 'The first quote included two optional coaching days.'),
        excerpt('budget', 715, 187, 'The revised quote leaves $800 for the sponsor to allocate.'),
      ],
    },
    memory: null,
  },
  {
    id: 'R02',
    slug: 'security-questionnaire-response',
    publicSlug: 'security-questionnaire-response',
    name: 'Security questionnaire response',
    alias:
      'AsterVale Excel security questionnaire review evidence library access controls retention deletion S1 S2 S3',
    category: 'rp',
    alsoIn: [],
    related: ['P01', 'H05', 'P02'],
    tags: ['Evidence', 'Human review'],
    initialViews: 0,
    summary:
      'See how a control owner caught a conflict in an Excel draft and why two of the three answers still need review.',
    alt: 'Three questions in a fictional Excel draft. The answer to S2 lists two access review schedules.',
    source: { project: 'AsterVale', outputFolder: 'RFP_Response' },
    inputs: [
      'Noumi_Security_and_Data_Handling.md',
      'Access_Control_Standard.md',
      'AsterVale_Specifications_Checklist_Response_v1.1.xlsx',
      'AsterVale_Security_Questionnaire_v1.0.xlsx',
      'AsterVale_Control_Owner_Notes.md',
    ],
    prompt:
      'Review AsterVale’s Excel security questionnaire against our checklist response, the evidence register and the control owner’s notes. A2 and A3 describe the same control. Check what the 24-hour clause actually covers. Keep v1.0 intact, change only Security!C2:E4 in a copy and reopen it to compare the answers with the QA Summary.',
    promptHighlights: ['Excel security questionnaire', 'Security!C2:E4'],
    result:
      'I saved a separate copy as v1.1. A5 replaces the expired encryption wording for S1. S2 is open because IT says monthly and Security says quarterly. The buyer’s 24-hour request in AV-040 concerns incident notification. A4 gives no deletion deadline for S3. The QA Summary still flags S1 and S3, so it misses S2. No one has approved or sent the workbook.',
    resultHighlights: ['S2', 'S3'],
    duration: '',
    files: [
      preview('AsterVale_Security_Questionnaire_v1.1.xlsx', 'Reviewed copy · S2 and S3 open'),
      preview('AsterVale_Security_Questionnaire_v1.0.xlsx', 'Original draft · S1 and S3 flagged'),
    ],
    evidence: {
      title: 'Compare the original draft, review and saved answers',
      description:
        'The original test used SurveyQA.xlsx for the draft (v1.0) and SurveyReviewed.xlsx for the reviewed copy (v1.1). These excerpts show the owner’s instructions and the answers in both files.',
      pages: [
        excerpt('survey', 535, 266, 'The first draft applied both review schedules to S2.'),
        excerpt(
          'survey-evidence',
          464,
          366,
          'The first pass flagged S1 and S3 but missed the conflict in S2.',
        ),
        excerpt('review', 448, 127, 'The owner flagged S2 and S3 before the file changed.'),
        excerpt(
          'reviewed',
          464,
          282,
          'The saved answers changed. The QA Summary still shows the first pass.',
        ),
      ],
    },
    memory: null,
  },
]
