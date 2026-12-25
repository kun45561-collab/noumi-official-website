import { PLUGINS_MENU_LINKS, PLUGINS_PATH } from './plugin-navigation'
import { featureLinks, featureReplacement } from './feature-routes'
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

const featureMenu = [...featureLinks, { label: 'Security', href: '/security' }]

type MenuChild = NonNullable<NonNullable<MenuSetting['header']>[number]['children']>[number]

/** Upgrade existing Security-only menus while preserving IDs, visibility and additional CMS links. */
export function featureMenuChildren(existing: MenuChild[] = []): MenuChild[] {
  const curated = featureMenu.map((link) => ({
    ...existing.find((child) => child.href === link.href),
    ...link,
  }))
  return [
    ...curated,
    ...existing.filter(
      (child) =>
        child.href !== '/features' &&
        !featureReplacement(child.href) &&
        !featureMenu.some((link) => link.href === child.href),
    ),
  ]
}

export const headerDefaults = [
  { label: 'Features', href: '/features', children: featureMenu },
  { label: 'Plugins', href: PLUGINS_PATH, children: [...PLUGINS_MENU_LINKS] },
  { label: 'Use Cases', href: USECASE_LIBRARY_PATH, children: USECASE_MENU_LINKS },
  {
    label: 'Resources',
    href: '/blog',
    children: resourceMenuLinks,
  },
  { label: 'Pricing', href: '/pricing' },
  { label: 'About Us', href: '/about' },
] as const satisfies NonNullable<MenuSetting['header']>
