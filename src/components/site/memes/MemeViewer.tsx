import { icon } from './icons.mjs'

export function MemeViewer() {
  return (
    <section className="mm-viewer" aria-label="Meme viewer" tabIndex={-1} hidden>
      <figure className="mm-figure">
        <div className="mm-frame" />
        <figcaption className="mm-caption" />
      </figure>
      <div className="mm-viewer-controls">
        <div className="mm-nav" role="group" aria-label="Meme position">
          <button
            type="button"
            data-step="-1"
            aria-label="Previous meme"
            dangerouslySetInnerHTML={{ __html: icon('arrow', 22) }}
          />
          <span className="mm-position" role="status" aria-atomic="true" />
          <button
            type="button"
            data-step="1"
            aria-label="Next meme"
            dangerouslySetInnerHTML={{ __html: icon('arrow', 22) }}
          />
        </div>
        <div className="mm-actions" role="group" aria-label="Copy, download and share">
          <a
            className="mm-download"
            aria-label="Download PNG"
            title="Download PNG"
            dangerouslySetInnerHTML={{ __html: icon('download') }}
          />
          <button
            type="button"
            data-copy="link"
            aria-label="Copy link"
            title="Copy link"
            dangerouslySetInnerHTML={{ __html: icon('link') }}
          />
          <button
            type="button"
            data-copy="caption"
            aria-label="Copy caption"
            title="Copy caption"
            dangerouslySetInnerHTML={{ __html: icon('copy') }}
          />
          <a
            className="mm-share"
            data-platform="linkedin"
            aria-label="Share on LinkedIn"
            title="Share on LinkedIn"
            target="_blank"
            rel="noopener noreferrer"
            dangerouslySetInnerHTML={{ __html: icon('linkedin', 18) }}
          />
          <a
            className="mm-share"
            data-platform="x"
            aria-label="Share on X"
            title="Share on X"
            target="_blank"
            rel="noopener noreferrer"
            dangerouslySetInnerHTML={{ __html: icon('x', 18) }}
          />
        </div>
        <button
          className="mm-close"
          type="button"
          aria-label="Close meme"
          title="Close meme"
          dangerouslySetInnerHTML={{ __html: icon('close') }}
        />
      </div>
      <div className="mm-viewer-status">
        <span className="mm-feedback" role="status" />
        <button type="button" className="mm-retry" hidden>
          Retry image
        </button>
      </div>
      <div className="mm-copy-fallback" hidden>
        <label htmlFor="mm-copy-fallback-input" />
        <input id="mm-copy-fallback-input" type="text" readOnly />
      </div>
    </section>
  )
}
