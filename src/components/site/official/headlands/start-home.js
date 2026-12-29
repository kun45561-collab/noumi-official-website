import { mountExamples } from './examples'

// The non-React workspace owns its DOM. Initialise it as soon as its markup has
// arrived, then let the React wrapper take ownership of cleanup during navigation.
function start(root) {
  if (!root || root.__noumiDispose || !root.querySelector('#reader #big')) return
  const stopExamples = mountExamples(root)
  root.__noumiDispose = () => {
    stopExamples()
    delete root.__noumiDispose
  }
}
window.__noumiStart = start
// The async script can arrive on either side of the streamed workspace.
// Bind as soon as its last element exists, without waiting for unrelated scripts.
function boot() {
  const root = document.querySelector('.headlands-hero')
  start(root)
  return !!root?.__noumiDispose
}
if (!boot() && document.readyState === 'loading') {
  const observer = new MutationObserver(() => {
    if (boot()) observer.disconnect()
  })
  observer.observe(document.documentElement, { childList: true, subtree: true })
  document.addEventListener('DOMContentLoaded', () => observer.disconnect(), { once: true })
}
