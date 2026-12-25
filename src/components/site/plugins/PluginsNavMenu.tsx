'use client'
import Link from 'next/link'
import { PLUGIN_CATEGORIES } from '@/lib/site/plugin-navigation'
import { ArtifactIcon } from './ArtifactIcon'
import { useId } from 'react'
import menuLogos from '@/lib/site/plugin-menu-logos.json'
import { scopePluginLogo } from '@/lib/site/plugin-logos'
import './PluginsNavMenu.css'

const examples = {
  connectors: ['Salesforce', 'Google Drive', 'Microsoft Teams', 'Gmail', 'Notion'],
  mcp: ['Atlassian Rovo', 'Miro', 'Docusign'],
  integrations: ['WhatsApp', 'Telegram', 'Discord'],
}
const artifacts = {
  skills: ['sheet', 'brief', 'slide'],
  packages: ['list', 'research', 'sheet'],
} as const

const appIcons: Record<string, string> = {
  'Atlassian Rovo': 'rovo.svg',
  Miro: 'miro.png',
  Docusign: 'docusign.png',
}

const marks: Record<string, string> = menuLogos

export function PluginsNavMenu({
  onSelect,
  links,
}: {
  links: readonly { href: string }[]
  onSelect?: (event: React.MouseEvent<HTMLAnchorElement>) => void
}) {
  const menuId = useId()
  return (
    <div className="pl-dd-list" data-plugin-navigation="">
      {PLUGIN_CATEGORIES.filter((category) =>
        links.some((link) => link.href === category.path),
      ).map(({ id, path, navLabel, navSubtitle }) => (
        <Link key={id} href={path} className="pl-dd-row" data-category={id} onClick={onSelect}>
          <span className="pl-dd-title">
            {navLabel}
            <small>{navSubtitle}</small>
          </span>
          <span className="pl-dd-samples" aria-hidden="true">
            {id === 'skills' || id === 'packages'
              ? artifacts[id].map((kind) => (
                  <span key={kind}>
                    <ArtifactIcon kind={kind} folder={id === 'packages'} />
                  </span>
                ))
              : examples[id].map((name) => (
                  <span key={name} title={name}>
                    {appIcons[name] ? (
                      <img
                        src={`/assets/plugins/nav/${appIcons[name]}`}
                        alt=""
                        width={18}
                        height={18}
                      />
                    ) : (
                      <span
                        dangerouslySetInnerHTML={{
                          __html: scopePluginLogo(marks[name], menuId + name),
                        }}
                      />
                    )}
                  </span>
                ))}
          </span>
        </Link>
      ))}
    </div>
  )
}
