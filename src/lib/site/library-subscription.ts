export const libraryConsent =
  'Get occasional emails from Noumi.ai with related templates and tips. Unsubscribe anytime.'
export const libraryPlacements = [
  'card',
  'detail',
  'example',
  'companion',
  'post_download',
  'worked_example',
  'workflow',
  'file',
] as const
export type LibraryPlacement = (typeof libraryPlacements)[number]
