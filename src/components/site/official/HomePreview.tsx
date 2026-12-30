'use client'

type PreviewProps = {
  name: string
  widths: number[]
  sizes: string
  src: string
  alt: string
  width?: number
  height?: number
}

export function recoverPreview(image: HTMLImageElement | null) {
  if (!image?.complete || image.naturalWidth || !image.currentSrc || image.currentSrc === image.src)
    return
  // Disable all candidates once, including the poster's second format.
  image
    .closest('picture')
    ?.querySelectorAll('source')
    .forEach((source) => {
      source.media = 'not all'
    })
}

export function previewSet(name: string, widths: number[]) {
  return widths
    .map((width) => '/assets/home/preview-sizes/' + name + '-' + width + '.avif ' + width + 'w')
    .join(', ')
}

// Keep the original as a no-script/browser fallback. The full viewers use
// that same original independently of the thumbnail selected here.
export function HomePreview({ name, widths, sizes, ...image }: PreviewProps) {
  return (
    <picture style={{ display: 'contents', borderRadius: 'inherit' }}>
      <source type="image/avif" sizes={sizes} srcSet={previewSet(name, widths)} />
      <img
        {...image}
        alt={image.alt}
        ref={recoverPreview}
        onError={(event) => recoverPreview(event.currentTarget)}
        loading="lazy"
        decoding="async"
        draggable={false}
      />
    </picture>
  )
}
