import type { MenuSetting } from '@/payload-types'
import { headerDefaults } from './header-defaults'
import { libraryPath, PRESALES_PLAYBOOK_PATH, USECASE_LIBRARY_PATH, USECASE_MENU_LINKS } from './usecase-library-routes'

function canonicalMenuHref(href: string) {
  if (href === '/use-cases/presales-playbook') return PRESALES_PLAYBOOK_PATH
  if (href === '/usecase' || href === '/usecases') return USECASE_LIBRARY_PATH
  const match = /^\/(?:usecase|usecases)\/([^/]+)$/.exec(href)
  return match ? libraryPath(match[1]) : href
}

export function withUseCaseLibraryMenu(menu: Pick<MenuSetting, 'header' | 'footer'>) {
  const source: NonNullable<MenuSetting['header']> = menu.header ?? headerDefaults
  const header = source.map((item) => {
    if (![PRESALES_PLAYBOOK_PATH, USECASE_LIBRARY_PATH].includes(canonicalMenuHref(item.href))) return item
    const current = (item.children || []).map((link) => ({ ...link, href: canonicalMenuHref(link.href) }))
    const extras = current.filter(({href}) => href !== USECASE_LIBRARY_PATH && !USECASE_MENU_LINKS.some(link => link.href === href))
    const publishedLinks = USECASE_MENU_LINKS.map((link) => ({ ...current.find(row => row.href === link.href), ...link }))
    return { ...item, href: USECASE_LIBRARY_PATH, children: [...publishedLinks.slice(0,-1), ...extras, publishedLinks[publishedLinks.length-1]] }
  })
  const footer = menu.footer?.map((column) => ({
    ...column,
    links: column.links?.map((link) => ({
      ...link,
      href: link.href === '/use-cases' && !/playbook/i.test(link.label) ? USECASE_LIBRARY_PATH : canonicalMenuHref(link.href),
    })),
  }))
  return { header, footer }
}
