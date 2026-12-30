// Only the media is prepared ahead of the viewport. Each section still owns
// its visibility, reduced-motion and playback rules.
export function savingData() {
  const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection
  return Boolean(connection?.saveData)
}

export function previewMargin(distance: number) {
  return (savingData() ? Math.min(320, distance) : distance) + 'px 0px'
}

export function prepareNear(target: Element, distance: number, prepare: () => void) {
  if (!window.IntersectionObserver) {
    prepare()
    return
  }

  // On a cold visit, give the hero priority. Scrolling, anchor navigation
  // and already visible content should never have to wait for window.load.
  let timer = 0
  function cleanup() {
    observer.disconnect()
    window.clearTimeout(timer)
    window.removeEventListener('load', idle)
    window.removeEventListener('scroll', start)
  }
  function start() {
    cleanup()
    prepare()
  }
  function idle() {
    timer = window.setTimeout(start, 500)
  }
  const observer = new IntersectionObserver(
    ([entry]) => {
      if (!entry.isIntersecting) return
      observer.disconnect()
      if (window.scrollY || entry.boundingClientRect.top < window.innerHeight) {
        start()
        return
      }
      window.addEventListener('scroll', start, { once: true, passive: true })
      if (document.readyState === 'complete') idle()
      else window.addEventListener('load', idle, { once: true })
    },
    { rootMargin: previewMargin(distance) },
  )
  observer.observe(target)
  return cleanup
}

export function prepareImages(container: Element) {
  for (const image of container.querySelectorAll('img')) {
    if (image.offsetWidth) image.loading = 'eager'
  }
}
