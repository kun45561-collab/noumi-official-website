// Shared by the rendered grid and the server's page metadata.
export const pageSize = 24

export function resourcePage(raw: string | null | undefined, count: number) {
  const pages = Math.max(1, Math.ceil(count / pageSize))
  const parsed = raw && /^[1-9]\d*$/.test(raw) ? Number(raw) : 1
  const page = Math.min(parsed, pages)
  const start = (page - 1) * pageSize
  return { page, pages, start, end: Math.min(count, start + pageSize) }
}
