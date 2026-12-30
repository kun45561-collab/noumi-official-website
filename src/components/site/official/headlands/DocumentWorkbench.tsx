import dynamic from 'next/dynamic'
import { useEffect, useRef, useState } from 'react'
import { prepareNear } from '../homePreviews'

// Use the same trusted product example, styles and controller as the comparison page.
// The frame keeps its desktop breakpoints independent of the width of the homepage.
const Reader = dynamic(async () => {
  const { default: chatgpt } = await import('@/app/(frontend)/compare/chatgpt.json')
  const start = chatgpt.html.indexOf('<div class="pg-workbench ')
  const end = chatgpt.html.indexOf('</div></section><section class="pf-section pf-outputs"', start)
  const example = chatgpt.html.slice(start, end)
  // The sheet and its detail lenses all share one full-resolution preview.
  // Leave the shared comparison page and the full-size reader untouched.
  const preview = example.replace(
    /<img [^>]*src="\/compare-pages\/assets\/parsing\/enterprise-slide\.png"[^>]*>/g,
    (img) =>
      '<picture style="display:contents"><source type="image/avif" srcset="/assets/home/preview-sizes/enterprise-2880.avif">' +
      img.replace('loading="lazy"', 'loading="eager" fetchpriority="high"') +
      '</picture>',
  )
  const frame = (content: string) => `<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<link rel="stylesheet" href="/compare-pages/v3.css">
<link rel="stylesheet" href="/compare-pages/v3-proof.css">
<style>
  /* The shared comparison stylesheet uses optional web fonts. Keep this
     reader on the same system face on first load and when reopened. */
  body.ed-standalone { --sans: system-ui, sans-serif; background: transparent; }
  /* Give lazy crops a visible box despite their negative offset until the image loads. */
  .pg-crop img { aspect-ratio: auto 1; }
  .pf-section { padding:0; }
  @media (min-width: 721px) {
    .pg-pair { grid-template-columns: minmax(0, 7fr) minmax(0, 3fr); }
    /* Share the extra height between the original sheet and the detail lens. */
    .pg-workbench {
      --extra: clamp(0px, 100vh - 669px, 167px);
      --pg-stage-h: calc(328px + var(--extra) * .67);
      --pg-lens-h: calc(158px + var(--extra) * .33);
    }
    .pg-output header > div { flex-direction: column; gap: 0; }
    .pg-reader { padding-inline: 8px; }
    .pg-block { padding-inline: 8px; }
    .pg-md td, .pg-md th { padding-inline: 3px; }
  }
</style>
<script>
  document.addEventListener('error', ({ target }) => {
    if (target instanceof HTMLImageElement && target.previousElementSibling instanceof HTMLSourceElement) {
      target.previousElementSibling.media = 'not all'
    }
  }, true)
</script></head>
<body class="ed-standalone"><div class="pf-section">${content}</div>
<script type="module">
  import { bindProof } from '/compare-pages/v3-proof.js'
  bindProof(document)
</script></body></html>`
  const thumbnail = frame(preview)
  const original = frame(example)
  return function DocumentFrame({ title, full = false }: { title: string; full?: boolean }) {
    return <iframe title={title} srcDoc={full ? original : thumbnail} />
  }
})

export default function DocumentWorkbench() {
  const preview = useRef<HTMLDivElement>(null)
  const full = useRef<HTMLDialogElement>(null)
  const [open, setOpen] = useState(false)
  const [nearby, setNearby] = useState(false)
  useEffect(() => {
    const area = preview.current
    if (!area) return
    // Keep the launcher available even before the reader and its assets load.
    // Discover the reader bundle before the large template wall starts fetching.
    const cancel = prepareNear(area, 3300, () => setNearby(true))
    const resize = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect
      if (!width || !height) return
      // Keep the full width on short screens and grow up to 25% taller when space allows.
      const frameHeight = Math.min(836, Math.max(669, Math.floor((height * 842) / width)))
      area.style.setProperty('--proof-height', frameHeight + 'px')
      area.style.setProperty('--proof-scale', String(Math.min(width / 842, height / frameHeight)))
    })
    resize.observe(area)
    return () => {
      cancel?.()
      resize.disconnect()
    }
  }, [])
  return (
    <div className="knowledge-proof" ref={preview}>
      {nearby && <Reader title="Compare the original document with parsed Markdown" />}
      <button
        type="button"
        aria-label="Open interactive document examples"
        onFocus={() => setNearby(true)}
        onClick={() => {
          setOpen(true)
          full.current?.showModal()
        }}
      />
      <dialog ref={full} aria-label="Document examples" onClose={() => setOpen(false)}>
        <form method="dialog">
          <button type="submit">Close</button>
        </form>
        {open && <Reader full title="Original documents and parsed Markdown" />}
      </dialog>
    </div>
  )
}
