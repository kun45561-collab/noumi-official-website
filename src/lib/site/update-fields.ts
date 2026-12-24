export const updatePath = '/blog/whats-new'
export const slugFormat = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
export function makeSlug(text: string) {
  return text
    .normalize('NFKD')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
}
export function safeDestination(value?: string | null) {
  if (!value || value.trim() !== value || /[\\\u0000-\u001f]/.test(value)) return false
  if (/^\/(?!\/)/.test(value)) return true
  try {
    const url = new URL(value)
    return url.protocol === 'https:' && !url.username && !url.password
  } catch {
    return false
  }
}
