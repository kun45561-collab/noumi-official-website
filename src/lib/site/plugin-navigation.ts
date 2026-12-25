import type { PluginCategoryConfig } from './plugins-catalog'

export const PLUGINS_PATH = '/plugins'

export function getPluginDetailPath(item: { slug: string; category: string }): string {
  return `${PLUGINS_PATH}/${item.category}/${item.slug}`
}

export const PLUGIN_CATEGORIES: readonly PluginCategoryConfig[] = [
  {
    id: 'connectors',
    path: '/plugins/connectors',
    tabLabel: 'Connectors',
    navLabel: 'Connectors',
    navSubtitle: 'Find client details across your apps',
    singular: 'Connector',
    appTrainingType: 'connectors',
  },
  {
    id: 'mcp',
    path: '/plugins/mcp',
    tabLabel: 'MCP',
    navLabel: 'MCP',
    navSubtitle: 'Check Jira tasks and track signatures',
    singular: 'MCP',
    appTrainingType: 'mcp',
  },
  {
    id: 'skills',
    path: '/plugins/skills',
    tabLabel: 'Skills',
    navLabel: 'Skills',
    navSubtitle: 'Generate proposals and slide decks',
    singular: 'Skill',
    appTrainingType: 'skills',
  },
  {
    id: 'packages',
    path: '/plugins/packages',
    tabLabel: 'Packages',
    navLabel: 'Packages',
    navSubtitle: 'Add a set of skills for your role',
    singular: 'Package',
    appTrainingType: 'plugins',
  },
  {
    id: 'integrations',
    path: '/plugins/integrations',
    tabLabel: 'Integrations',
    navLabel: 'Integrations',
    navSubtitle: 'Message Noumi from your phone',
    singular: 'Integration',
    appTrainingType: 'home',
  },
] as const

export const PLUGINS_MENU_LINKS = PLUGIN_CATEGORIES.map((c) => ({
  label: c.navLabel,
  href: c.path,
})) as readonly { label: string; href: string }[]
