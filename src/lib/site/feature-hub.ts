import { featureLinks } from './feature-routes'

/** Shared by the rendered catalogue, its structured data and sitemap. */
export const FEATURE_HUB_UPDATED = '2026-12-15'

export const featureCards = [
  {
    ...featureLinks[0],
    image: 'expertise',
    alt: 'Noumi turns meeting decisions and action items into diagrams, documents and spreadsheets.',
    description:
      'Give Noumi a goal and the source files. It plans the steps, drafts the deliverables and flags gaps for you to review.',
  },
  {
    ...featureLinks[1],
    image: 'context',
    alt: 'A customer project connects CRM records, emails, recordings and reference files to a deliverable.',
    description:
      'Keep customer requirements, files and decisions together. Noumi remembers what changed and carries it into your next proposal.',
  },
  {
    ...featureLinks[2],
    image: 'fluency',
    alt: 'Examples of a consultant’s work guide how Noumi prepares the next report, chart and proposal.',
    description:
      'Turn your edits and feedback into reusable skills. Noumi applies your templates, writing style and review rules to the next bid.',
  },
] as const

export const featureQuestions = [
  {
    question: 'How is Noumi different from a general AI assistant?',
    answer:
      'Noumi works with the files, decisions and review rules in a customer project. You can give it a multi-step assignment, inspect the plan and review editable deliverables alongside the source material.',
  },
  {
    question: 'What file types can Noumi work with?',
    answer:
      'You can add Word documents, PDFs, Excel workbooks, CSV files, PNG and JPEG images, and audio recordings in MP3, WAV or M4A format.',
  },
  {
    question: 'How does persistent memory work?',
    answer:
      'Project memory keeps decisions and files available across conversations in the same project. Global preferences can apply to multiple projects. You can review, correct or remove saved entries.',
  },
  {
    question: 'Can my team use the same workspace?',
    answer:
      'Yes. Workspace owners can invite teammates to a project to share files and start their own work threads. Each collaborator’s private conversations stay separate.',
  },
  {
    question: 'What is the Agent Training Ground?',
    answer:
      'The Agent Training Ground is where you turn templates, evaluation criteria and style guides into reusable skills. For example, you can teach Noumi to include a source reference for each compliance claim.',
  },
  {
    question: 'What do I need to get started?',
    answer:
      'Start with one customer request and a relevant product guide. Ask Noumi to identify requirements and missing evidence, then review the results before sharing them with the buyer.',
  },
] as const
