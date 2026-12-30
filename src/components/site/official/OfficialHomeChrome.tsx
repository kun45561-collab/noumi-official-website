import { PLUGINS_PATH } from '@/lib/site/plugin-navigation'
import { PluginsNavMenu } from '../plugins/PluginsNavMenu'
import { isDefaultProductEntry, productEntry } from './headlands/productEntry'
import footerDefaults from '@/lib/site/footer-defaults.json'
import { updatePath } from '@/lib/site/update-fields'
import { USECASE_LIBRARY_PATH } from '@/lib/site/usecase-library-routes'
import { featureMenuChildren, headerDefaults } from '@/lib/site/header-defaults'
import {
  OfficialFooterContact,
  OfficialFooterLanguage,
  OfficialFooterProductLink,
} from './OfficialFooterControls'
import type { MenuSetting } from '@/payload-types'
import { safeHref } from '@/lib/site/managed-routing'
import Link from 'next/link'
import type { PointerEvent } from 'react'

import { HOME_ASSETS } from '@/lib/site/homepage-assets'
import {
  OFFICIAL_PRODUCT_AUTH_TARGET_PATH,
  OFFICIAL_PRODUCT_AUTH_URL,
} from '@/lib/site/official-site'

import { UseCaseNavIcon } from './UseCaseNavIcon'

type HeaderItem = NonNullable<MenuSetting['header']>[number]

// Features and Use Cases have a direct link beside their disclosures. Treat the whole item
// (including the space between them and the dropdown) as one hover target.
function disclosureFor(target: HTMLElement) {
  return target instanceof HTMLDetailsElement ? target : target.querySelector('details')
}

const desktopHover = {
  onPointerEnter(event: PointerEvent<HTMLElement>) {
    if (event.pointerType !== 'mouse') return
    const group = disclosureFor(event.currentTarget)
    if (!group || group.open) return
    group.dataset.preview = 'true'
    group.open = true
  },
  onPointerLeave(event: PointerEvent<HTMLElement>) {
    if (event.pointerType !== 'mouse') return
    const group = disclosureFor(event.currentTarget)
    if (!group?.dataset.preview) return
    const active = document.activeElement
    if (group.contains(active) && active?.matches(':focus-visible')) return
    group.open = false
    delete group.dataset.preview
  },
}

/** 官网导航可高亮项。 */
function withWhatsNewLink<LinkItem extends { href: string; label: string }>(
  links: LinkItem[],
  after: string,
): (LinkItem | { href: string; label: string; hidden?: boolean; id?: string })[] {
  const label = "What's New"
  if (links.some((link) => link.href === updatePath)) {
    return links.map((link) => link.href === updatePath ? { ...link, label } : link)
  }
  const preferred = links.findIndex((link) => link.href === after)
  const index = preferred < 0 ? links.length : preferred + 1
  return [...links.slice(0, index), { href: updatePath, label }, ...links.slice(index)]
}

export type ActiveNavItem = (typeof headerDefaults)[number]['href'] | '/compare'

/**
 * 官网统一主导航
 * @param props 当前激活的导航项
 * @returns 全站头部
 */
export function OfficialHomeHeader(props: {
  activeItem?: ActiveNavItem
  menu?: MenuSetting | null
  category?: string | null
  pathname?: string
}) {
  const { activeItem, category, menu, pathname } = props
  const ctaHref = productEntry(
    pathname,
    menu?.ctaHref && safeHref(menu.ctaHref) ? menu.ctaHref : OFFICIAL_PRODUCT_AUTH_URL,
  )
  const ctaLabel = menu?.ctaLabel || 'Try Noumi Free'
  const headerItems: HeaderItem[] = menu ? (menu.header ?? []) : headerDefaults
  const visibleHeaderItems = headerItems.filter((item) => !item.hidden && safeHref(item.href))
  const renderNavigation = (mobile: boolean) =>
    visibleHeaderItems.map((item) => {
      const isUseCaseMenu = item.href === USECASE_LIBRARY_PATH
      const isFeatureMenu = item.href === '/features'
      const isPluginsMenu = item.href === PLUGINS_PATH
      const hasOverview = isUseCaseMenu || isFeatureMenu || isPluginsMenu
      const isResources = item.href === '/blog' || item.label.trim().toLowerCase() === 'resources'
      const links = isFeatureMenu
        ? featureMenuChildren(item.children ?? [])
        : isResources
          ? withWhatsNewLink(item.children ?? [], '/blog?category=ai-tools')
          : item.children ?? []
      const children = links.filter(
        (child) =>
          !child.hidden &&
          safeHref(child.href) &&
          (!isUseCaseMenu || child.href !== USECASE_LIBRARY_PATH),
      )
      const isComparison = (href: string) => href === '/compare' || href.startsWith('/compare/')
      const isFreeLibrary = (href: string) =>
        href === '/resources' || href.startsWith('/resources/')
      const resourceColumns =
        (item.href === '/blog' || item.label.toLowerCase() === 'resources') &&
        children.some((child) => isComparison(child.href) || isFreeLibrary(child.href))
      const categoryHref =
        pathname === '/blog' && category ? `/blog?category=${encodeURIComponent(category)}` : null
      const currentChild =
        children.find((child) => categoryHref === child.href) ??
        children.find((child) => pathname === child.href) ??
        children.find((child) => pathname?.startsWith(`${child.href}/`))
      const active =
        activeItem === item.href ||
        pathname === item.href ||
        (item.href !== '/' && pathname?.startsWith(`${item.href}/`)) ||
        Boolean(currentChild)
      const link = (
        <Link
          className={
            mobile
              ? 'mobile-nav__link'
              : [item.href === '/about' && 'site-nav__about', active && 'is-active']
                  .filter(Boolean)
                  .join(' ') || undefined
          }
          aria-current={active ? (pathname === item.href ? 'page' : 'location') : undefined}
          data-plugin-navigation={isPluginsMenu ? '' : undefined}
          href={item.href}
        >
          {item.label}
        </Link>
      )
      const renderChild = (child: (typeof children)[number]) => (
        <Link
          key={child.id || child.href}
          href={child.href}
          aria-current={
            child === currentChild
              ? pathname === child.href || categoryHref === child.href
                ? 'page'
                : 'location'
              : undefined
          }
          onClick={(event) => {
            const group = event.currentTarget.closest('details')
            if (group) group.open = false
          }}
          className={mobile ? 'mobile-nav__link' : undefined}
        >
          {isUseCaseMenu ? (
            <>
              <UseCaseNavIcon href={child.href} />
              <span>{child.label}</span>
            </>
          ) : (
            child.label
          )}
        </Link>
      )
      if (!children.length) return <span key={item.id || item.href}>{link}</span>
      const disclosure = (
        <details
          className={[
            'managed-nav-group',
            (isUseCaseMenu || isPluginsMenu) && 'managed-nav-group--use-cases',
            isPluginsMenu && 'managed-nav-group--plugins',
            isFeatureMenu && 'managed-nav-group--features',
            active && 'is-active',
            resourceColumns && 'managed-nav-group--resources',
          ]
            .filter(Boolean)
            .join(' ')}
          key={item.id || item.href}
          name={mobile ? 'mobile-primary' : 'desktop-primary'}
          onKeyDown={(event) => {
            if (event.key === 'Escape') {
              event.currentTarget.open = false
              event.currentTarget.querySelector('summary')?.focus()
            }
          }}
          onBlur={(event) => {
            if (!mobile && !event.currentTarget.contains(event.relatedTarget as Node | null)) {
              event.currentTarget.open = false
            }
          }}
          onToggle={(event) => {
            if (!event.currentTarget.open) delete event.currentTarget.dataset.preview
          }}
          {...(!mobile && !hasOverview ? desktopHover : {})}
        >
          <summary
            aria-label={
              isPluginsMenu
                ? 'Plugins categories'
                : isUseCaseMenu
                  ? 'Use Cases categories'
                  : isFeatureMenu
                    ? 'Features menu'
                    : undefined
            }
            onClick={(event) => {
              const group = event.currentTarget.parentElement as HTMLDetailsElement
              if (group.open && group.dataset.preview) {
                event.preventDefault()
                if (event.detail === 0) delete group.dataset.preview
              }
            }}
          >
            {!hasOverview && item.label}
          </summary>
          <div className="managed-nav-children">
            {isPluginsMenu ? (
              <PluginsNavMenu
                links={children}
                onSelect={(event) => {
                  const group = event.currentTarget.closest('details')
                  if (group) group.open = false
                }}
              />
            ) : resourceColumns ? (
              <>
                <div data-resource-nav-group="blog">
                  {children
                    .filter((child) => !isComparison(child.href) && !isFreeLibrary(child.href))
                    .map(renderChild)}
                </div>
                <div data-resource-nav-group="comparisons">
                  {children.filter((child) => isComparison(child.href)).map(renderChild)}
                </div>
                <div data-resource-nav-group="free-library">
                  {children.filter((child) => isFreeLibrary(child.href)).map(renderChild)}
                </div>
              </>
            ) : (
              children.map(renderChild)
            )}
          </div>
        </details>
      )
      return hasOverview ? (
        <div
          className={isUseCaseMenu ? 'use-cases-nav' : 'features-nav'}
          key={item.id || item.href}
          {...(mobile ? {} : desktopHover)}
        >
          {link}
          {disclosure}
        </div>
      ) : (
        disclosure
      )
    })

  return (
    <header className="site-header site-header--home" data-official-nav id="nav">
      <div className="container nav-row">
        <Link aria-label="Noumi home" className="brand" href="/" prefetch={false}>
          <img
            alt="Noumi icon"
            className="brand__icon brand__icon--img"
            src={HOME_ASSETS.logo}
            width={30}
            height={30}
          />
          <span className="brand__wordmark">Noumi.ai</span>
        </Link>

        <nav aria-label="Primary" className="site-nav">
          {renderNavigation(false)}
        </nav>
        <Link
          className="button button--dark button--nav noumi-modern-cta"
          data-analytics-cta-id="home_header_try_free"
          data-analytics-event="official_cta_clicked"
          data-analytics-placement="header"
          data-analytics-target-path={OFFICIAL_PRODUCT_AUTH_TARGET_PATH}
          href={ctaHref}
        >
          {ctaLabel}
        </Link>

        <div
          className="mobile-nav"
          onKeyDown={(event) => {
            if (event.key !== 'Escape') return
            const toggle =
              event.currentTarget.querySelector<HTMLInputElement>('.mobile-nav__toggle')
            if (toggle?.checked) {
              toggle.checked = false
              toggle.focus()
            }
          }}
          onBlur={(event) => {
            if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) {
              const toggle =
                event.currentTarget.querySelector<HTMLInputElement>('.mobile-nav__toggle')
              if (toggle) toggle.checked = false
            }
          }}
        >
          <input
            aria-label="Toggle menu"
            className="mobile-nav__toggle"
            id="mobile-nav-home"
            type="checkbox"
          />
          <label className="mobile-nav__summary" htmlFor="mobile-nav-home">
            Menu
          </label>
          <div className="mobile-nav__panel">
            <div className="mobile-nav__panel-inner">
              <nav aria-label="Mobile primary navigation" className="mobile-nav__group">
                {renderNavigation(true)}
                <Link
                  className="mobile-nav__cta noumi-modern-cta"
                  data-analytics-cta-id="home_header_try_free"
                  data-analytics-event="official_cta_clicked"
                  data-analytics-placement="header"
                  data-analytics-target-path={OFFICIAL_PRODUCT_AUTH_TARGET_PATH}
                  href={ctaHref}
                >
                  {ctaLabel}
                </Link>
              </nav>
            </div>
          </div>
        </div>
      </div>
    </header>
  )
}

/**
 * 官网统一页脚
 * @returns 官网统一页脚
 */
export function OfficialHomeFooter({ menu }: { menu?: MenuSetting | null } = {}) {
  const description = menu?.description?.trim()
  const footerDescription =
    !description ||
    description === 'A personal AI workspace built for Business & Solutions professionals' ||
    description === 'The trustworthy AI teammate for presales & solution consultants.' ||
    description === 'The trustworthy AI teammate for presales and solution consultants.'
      ? footerDefaults.description
      : description

  const oldCopyright = [
    '© 2026 Noumi. All rights reserved.',
    '© 2026 Noumi.ai All rights reserved.',
  ]
  const footerCopyright =
    !menu?.copyright || oldCopyright.includes(menu.copyright.trim())
      ? footerDefaults.copyright
      : menu.copyright
  const savedColumns: NonNullable<MenuSetting['footer']> = menu?.footer ?? footerDefaults.footer
  const columns = savedColumns.map((column) => {
    if (column.title.trim().toLowerCase() === 'product') {
      const links = (column.links ?? []).map((link) =>
        link.label.trim().toLowerCase() === 'use cases' &&
        (link.href === '/usecase' || link.href === '/use-cases')
          ? { ...link, href: USECASE_LIBRARY_PATH }
          : link,
      )
      return { ...column, links }
    }
    if (column.title.trim().toLowerCase() === 'resources') {
      const links = withWhatsNewLink(column.links ?? [], '/blog').map((link) =>
        link.href === '/resources/memes' && link.label.trim() === 'Presales Memes'
          ? { ...link, label: 'Project Memes' }
          : link,
      )
      if (!links.some((link) => link.href === '/resources/memes')) {
        links.push({ label: 'Project Memes', href: '/resources/memes', hidden: false })
      }
      return { ...column, links }
    }
    if (
      column.title !== 'Company' ||
      column.links?.some((link) => link.href === '/open-source-notices')
    )
      return column
    return {
      ...column,
      links: [
        ...(column.links ?? []),
        { label: 'Open Source Notices', href: '/open-source-notices', hidden: false },
      ],
    }
  })
  return (
    <footer className="site-footer" id="footer">
      <div className="container footer-grid">
        <div className="footer-brand">
          <Link aria-label="Noumi home" className="brand brand--footer" href="/">
            <img
              alt="Noumi logo"
              aria-hidden="true"
              className="brand__icon brand__icon--img"
              src={HOME_ASSETS.logo}
              width={30}
              height={30}
              loading="lazy"
              decoding="async"
            />
            <span className="brand__wordmark">Noumi.ai</span>
          </Link>
          <p className="footer-note">{footerDescription}</p>
          <nav className="footer-social-icons" aria-label="Social media">
            {[
              { label: 'YouTube', href: 'https://www.youtube.com/@Noumi-AI', icon: 'youtube' },
              {
                label: 'LinkedIn',
                href: 'https://www.linkedin.com/company/noumi-ai',
                icon: 'linkedin',
              },
              { label: 'X', href: 'https://x.com/Noumi_ai', icon: 'x' },
            ].map(({ label, href, icon }) => (
              <a
                className="footer-social-icon"
                key={label}
                href={href}
                aria-label={label}
                target="_blank"
                rel="noopener noreferrer"
              >
                <img
                  src={`/assets/redesign/footer-social-${icon}.svg`}
                  alt={`${label} logo`}
                  aria-hidden="true"
                  width={16}
                  height={16}
                  loading="lazy"
                  decoding="async"
                />
              </a>
            ))}
          </nav>
        </div>
        {columns
          .filter((column) => !column.hidden)
          .map((column) => (
            <div className="footer-column" key={column.title}>
              <h2 className="footer-heading">{column.title}</h2>
              {(column.links || [])
                .filter((link) => !link.hidden && safeHref(link.href))
                .map((link) =>
                  link.href.startsWith('mailto:') ? (
                    <OfficialFooterContact
                      key={link.href}
                      label={link.label}
                      email={link.href.slice(7).split('?')[0] || menu?.email || ''}
                    />
                  ) : isDefaultProductEntry(link.href) ? (
                    <OfficialFooterProductLink
                      href={link.href}
                      key={link.href}
                      label={link.label}
                    />
                  ) : (
                    <Link
                      data-plugin-navigation={link.href === PLUGINS_PATH ? '' : undefined}
                      href={link.href}
                      key={link.href}
                      prefetch={false}
                    >
                      {link.label}
                    </Link>
                  ),
                )}
            </div>
          ))}
      </div>
      {menu && (
        <div className="container">
          {menu.phone && <p>{menu.phone}</p>}
          {menu.address && <p>{menu.address}</p>}
          {menu.icp && <p>{menu.icp}</p>}
          {menu.publicSecurity && <p>{menu.publicSecurity}</p>}
        </div>
      )}
      <div className="container footer-bottom">
        <span>{footerCopyright}</span>
        <OfficialFooterLanguage />
      </div>
    </footer>
  )
}
