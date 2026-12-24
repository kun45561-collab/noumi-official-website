export const MEMES_PATH = '/resources/memes'

export const MEME_CATEGORIES = [
  {
    key: 'all',
    slug: '',
    label: 'All',
    shortLabel: 'All',
    heading: 'Project',
    seoTitle: 'Project Memes for Client-Facing Teams',
    description:
      'Browse and download memes about client projects for presales, bid, business analysis and delivery teams.',
    index: true,
  },
  {
    key: 'presales',
    slug: 'presales',
    label: 'Presales',
    shortLabel: 'Presales',
    heading: 'Sales Engineer',
    seoTitle: 'Sales Engineer Memes for Presales Teams',
    description:
      'Memes for sales engineers and solution consultants about live demos, technical discovery and the promises made on sales calls.',
    index: true,
  },
  {
    key: 'bid',
    slug: 'bid-and-proposal',
    label: 'Bid & Proposal',
    shortLabel: 'Bids',
    heading: 'RFP & Proposal',
    seoTitle: 'RFP & Proposal Memes',
    description:
      'RFP and proposal memes about Friday tender drops, bid decisions, security questionnaires and the last minutes before submission.',
    index: true,
  },
  {
    key: 'ba',
    slug: 'business-analyst',
    label: 'Business Analyst',
    shortLabel: 'Analysts',
    heading: 'Business Analyst',
    seoTitle: 'Business Analyst Memes',
    description:
      'Memes for business analysts about requirements workshops, conflicting stakeholder requests and tracing scope through delivery.',
    index: true,
  },
  {
    key: 'pm',
    slug: 'project-management',
    label: 'PM & Delivery',
    shortLabel: 'Delivery',
    heading: 'Project Manager',
    seoTitle: 'Project Manager Memes',
    description:
      'Project management memes about scope creep, delivery handoffs and the quiet optimism of a go-live plan.',
    index: true,
  },
  {
    key: 'cross-role',
    slug: 'cross-role',
    label: 'Cross-Role',
    shortLabel: 'Cross-Role',
    heading: 'Cross-Role',
    seoTitle: 'Cross-Role Memes',
    description: 'Memes about the meetings and handoffs that bring client project teams together.',
    index: false,
  },
] as const

export const MEMES_COLLECTION_NAME = `${MEME_CATEGORIES[0].heading} Memes`

export type MemeCategory = (typeof MEME_CATEGORIES)[number]
export type MemeRoleKey = MemeCategory['key']

export function memeCategoryPath({ slug }: MemeCategory) {
  return slug ? `${MEMES_PATH}/${slug}` : MEMES_PATH
}

export const MEME_INDEX_PATHS = MEME_CATEGORIES.filter((category) => category.index).map(
  memeCategoryPath,
)
