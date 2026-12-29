import { mountExamples } from './examples'

// The non-React workspace owns its DOM. Initialise it as soon as its markup has
// arrived, then let the React wrapper take ownership of cleanup during navigation.
function start(root) {
  if (!root || root.__noumiDispose || !root.querySelector('#reader')) return
  const stopExamples = mountExamples(root)
  root.__noumiDispose = () => {
    stopExamples()
    delete root.__noumiDispose
  }
}
window.__noumiStart = start
const boot = () => start(document.querySelector('.headlands-hero'))
if (document.readyState === 'loading')
  document.addEventListener('DOMContentLoaded', boot, { once: true })
else boot()
