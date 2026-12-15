import 'server-only'
import pages from './pages.json'
import rawMotion from './interactions.json'
import type { MotionEvent, MotionList, PageMotion } from './types'
import { createManagedMetadata } from '../managed-settings'

// Widen the export before Object.values so TypeScript does not infer a union of hundreds of event shapes.
const interactions = rawMotion as unknown as {
  events: Record<string, MotionEvent>
  actionLists: Record<string, MotionList>
}

export type PrototypePageData = (typeof pages)['/']
export function getPrototypePage(route: string): PrototypePageData | undefined {
  return (pages as Record<string, PrototypePageData>)[route]
}
export async function prototypeMetadata(
  route: string,
  images?: { image: string; supersededImage: string },
) {
  const page = getPrototypePage(route)
  return page
    ? {
        ...(await createManagedMetadata({
          title: page.title,
          description: page.description,
          pathname: route,
          ...images,
        })),
        ...(page.template ||
        route.startsWith('/template-info/') ||
        ['/protected', '/not-found'].includes(route)
          ? { robots: { index: false, follow: false } }
          : {}),
      }
    : {}
}
export function getPageMotion(page: PrototypePageData): PageMotion {
  const events = Object.values(interactions.events).filter((event) => {
    const id = event.target.id
    if (id?.includes('|') && !id.startsWith(page.pageId + '|')) return false
    return id
      ? page.html.includes(`data-w-id="${id.split('|').at(-1)}"`)
      : Boolean(event.target.selector)
  })
  const lists: Record<string, MotionList> = {}
  for (const event of events) {
    const id = event.action.config.actionListId
    const list = interactions.actionLists[id]
    if (list) lists[id] = list
  }
  return { events, lists }
}
