import type previews from './usecase-review-previews.json'

// Leave the full file names intact for matching and search. The shared display
// names keep the version visible in the tree, artifact rail and mobile dialog.
export const reviewFileLabels = {
  'AsterVale_Willow_Consulting_Proposal.docx': 'Willow proposal.docx',
  'AsterVale_Security_Questionnaire_v1.0.xlsx': 'Security v1.0.xlsx',
  'AsterVale_Security_Questionnaire_v1.1.xlsx': 'Security v1.1.xlsx',
} satisfies Record<keyof typeof previews, string>

export function reviewFileLabel(filename: string) {
  return Object.hasOwn(reviewFileLabels, filename)
    ? reviewFileLabels[filename as keyof typeof reviewFileLabels]
    : undefined
}
