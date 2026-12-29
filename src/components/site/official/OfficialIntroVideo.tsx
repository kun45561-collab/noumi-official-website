'use client'

import { LazyFilm } from './LazyFilm'

/** Homepage introduction film, loaded only when the visitor starts it. */
export function OfficialIntroVideo() {
  return (
    <section aria-labelledby="intro-video-title" className="redesign-intro-video" id="intro-video">
      <div className="redesign-shell">
        <h2 id="intro-video-title" className="redesign-intro-video__title">
          <span>From discovery to delivery, Noumi brings</span>{' '}
          <span>
            <strong>expert execution</strong> and <strong>proactive guidance.</strong>
          </span>
        </h2>
        <div className="redesign-intro-video__frame">
          <LazyFilm
            glassPlayButton
            ariaLabel="Meet Noumi: Your Secure Workspace for Requirements, Proposals, Decks and More"
            sizes="(max-width: 745px) calc(100vw - 32px), (max-width: 816px) 88.25vw, (max-width: 1224px) 720px, (max-width: 1577px) 58.833vw, 928px"
          />
        </div>
      </div>
    </section>
  )
}
