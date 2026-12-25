import { readStoredConsent } from '@/lib/site/consent'
import { PLUGIN_COPY_COMPLETED_EVENT, type PluginCopyKind } from '@/lib/site/plugins-analytics'

export async function copyPluginText(
  text: string,
  kind: PluginCopyKind,
  index?: number,
): Promise<boolean> {
  const path = window.location.pathname
  const allowed = readStoredConsent()?.analytics === true
  const copied = await writeClipboard(text)
  if (copied && allowed) {
    document.dispatchEvent(
      new CustomEvent(PLUGIN_COPY_COMPLETED_EVENT, { detail: { kind, path, index } }),
    )
  }
  return copied
}

// The local preview may be served over HTTP without the async clipboard API.
async function writeClipboard(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    const previous = document.activeElement
    const field = document.createElement('textarea')
    field.value = text
    field.style.cssText = 'position:fixed;top:0;opacity:0'
    document.body.appendChild(field)
    field.select()
    try {
      return document.execCommand('copy')
    } catch {
      return false
    } finally {
      field.remove()
      if (previous instanceof HTMLElement) previous.focus({ preventScroll: true })
    }
  }
}
