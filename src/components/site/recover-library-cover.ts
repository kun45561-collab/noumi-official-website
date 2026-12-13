// A responsive candidate may fail before hydration or after a viewport change.
// Use the original once, retaining the alt text if the original is also unavailable.
export function recoverCover(image: HTMLImageElement | null) {
  if (image?.srcset && image.complete && !image.naturalWidth && image.currentSrc && image.currentSrc !== image.src) {
    image.removeAttribute('srcset')
  }
}
