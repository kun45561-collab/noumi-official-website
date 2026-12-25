import { PLUGIN_SCENARIO_MAP, type WorkflowParam } from './plugins-catalog'

export type PluginQuery = Partial<Record<'workflow' | 'scenario' | 'q', string | string[]>>

function first(parameter: string | string[] | undefined) {
  return (Array.isArray(parameter) ? parameter[0] : parameter) || ''
}

export function readPluginQuery(params: PluginQuery) {
  const value = (first(params.workflow) || first(params.scenario))
    .trim()
    .toLowerCase() as WorkflowParam
  return {
    initialWorkflow: PLUGIN_SCENARIO_MAP.has(value) ? value : ('all' as const),
    initialQuery: first(params.q),
  }
}

export function isUnfilteredPluginQuery(params: PluginQuery) {
  return !['workflow', 'scenario', 'q', 'category', 'type'].some((key) =>
    Object.hasOwn(params, key),
  )
}
