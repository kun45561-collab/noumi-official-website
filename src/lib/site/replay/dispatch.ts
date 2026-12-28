type ReplayHandler = (name: string, properties: Record<string, unknown>) => void

let active: ReplayHandler | null = null

export function registerReplayHandler(handler: ReplayHandler) {
  active = handler
  return () => {
    if (active === handler) active = null
  }
}

/** 现有业务埋点的唯一回放出口；页面浏览由录制控制器负责，避免重复。 */
export function trackOfficialReplay(name: string, properties: Record<string, unknown>) {
  if (name !== 'official_page_viewed') active?.(name, properties)
}
