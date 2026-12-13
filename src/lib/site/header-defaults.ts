import { USECASE_LIBRARY_PATH, USECASE_MENU_LINKS } from './usecase-library-routes'
import type { MenuSetting } from '@/payload-types'
import footerDefaults from './footer-defaults.json'

export const comparisonMenuLinks =
  footerDefaults.footer.find((column) => column.title === 'Compare')?.links ?? []

export const freeLibraryMenuLinks = [
  { label: 'Free Library', href: '/resources' },
  { label: 'Templates', href: '/resources/templates' },
  { label: 'AI Skills', href: '/resources/ai-skills' },
]

export const resourceMenuLinks = [
  { label: 'Blog', href: '/blog' },
  { label: 'Productivity', href: '/blog?category=productivity' },
  { label: 'Tutorials', href: '/blog?category=tutorials' },
  { label: 'AI Tools', href: '/blog?category=ai-tools' },
  { label: 'Comparisons', href: '/compare' },
  ...comparisonMenuLinks.filter((link) => link.href !== '/compare').slice(0, 5),
  ...freeLibraryMenuLinks,
]

export const headerDefaults = [
  { label: 'Features', href: '/features', children: [{ label: 'Security', href: '/security' }] },
  { label: 'Use Cases', href: USECASE_LIBRARY_PATH, children: USECASE_MENU_LINKS },
  {
    label: 'Resources',
    href: '/blog',
    children: resourceMenuLinks,
  },
  { label: 'Pricing', href: '/pricing' },
  { label: 'About Us', href: '/about' },
] as const satisfies NonNullable<MenuSetting['header']>
