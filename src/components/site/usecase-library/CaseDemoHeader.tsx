import { OFFICIAL_PRODUCT_AUTH_TARGET_PATH } from '@/lib/site/official-site'
import styles from './library.module.css'

export const CASE_GUIDE_TITLE_SUFFIX = 'Prompts, Examples and How-to Guide'

export type CaseDemoIntro = {
  standaloneHeading?: boolean
  continuousHeading?: boolean
  heading: string
  introduction: string
  tryHref: string
}

export function CaseTryLink({ href, placement }: { href: string; placement: 'hero' | 'workflow' }) {
  return (
    <a
      className={styles.try}
      href={href}
      data-analytics-event="official_cta_clicked"
      data-analytics-action="try_in_noumi"
      data-analytics-cta-id={'usecase_try_in_noumi_' + placement}
      data-analytics-placement={placement}
      data-analytics-target-path={OFFICIAL_PRODUCT_AUTH_TARGET_PATH}
    >
      Try in Noumi <svg width="15" height="15" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M4 12 12 4M5 4h7v7" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
    </a>
  )
}

export function CaseDemoHeader({
  intro,
  demoId,
  onPlay,
  playLabel,
  playReady = true,
  playDisabled = false,
}: {
  intro: CaseDemoIntro
  demoId: string
  onPlay: () => void
  playLabel: 'Play' | 'Playing…'
  playReady?: boolean
  playDisabled?: boolean
}) {
  const headingParts = intro.continuousHeading ? null : intro.heading.match(/^([^:]+:) (.+)$/) ?? intro.heading.match(/^(RFP Compliance Matrix) (Example in Excel)$/)

  return (
    <header className={styles.detailHero}>
      <h1>
        {headingParts ? (
          <>
            {headingParts[1]} <br />
            <span className={styles.detailTitleContinuation}>{headingParts[2]}</span>
          </>
        ) : (
          intro.heading
        )}
        {!intro.standaloneHeading && <>{' '}<span className={styles.detailGuideLabel}>{CASE_GUIDE_TITLE_SUFFIX}</span></>}
      </h1>
      {intro.standaloneHeading && <span className={styles.detailGuideLabel}>{CASE_GUIDE_TITLE_SUFFIX}</span>}
      <div className={styles.detailIntro}>
        <p>{intro.introduction}</p>
        <div className={styles.detailActions}>
          <button
            className={styles.play}
            type="button"
            aria-controls={demoId}
            disabled={!playReady}
            aria-busy={!playReady || undefined}
            aria-disabled={playDisabled || !playReady || undefined}
            data-replay-action="replay"
            data-analytics-event="official_cta_clicked"
            data-analytics-action="play"
            data-analytics-cta-id="usecase_play_hero"
            data-analytics-placement="hero"
            onClick={onPlay}
          >
            <span className={styles.playIcon} aria-hidden="true">
              <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.65">
                {playDisabled || !playReady ? (
                  <path
                    className={styles.playActivity}
                    d="M10 4.3a5.7 5.7 0 1 1-5.7 5.7"
                    strokeLinecap="round"
                  />
                ) : (
                  <path d="M7 5.9v8.2a.8.8 0 0 0 1.25.66l6.15-4.1a.8.8 0 0 0 0-1.32l-6.15-4.1A.8.8 0 0 0 7 5.9Z" />
                )}
              </svg>
            </span>
            {playLabel}
          </button>
          <CaseTryLink href={intro.tryHref} placement="hero" />
        </div>
      </div>
      <noscript>
        <style>{'[data-replay-action="replay"]{display:none}'}</style>
      </noscript>
    </header>
  )
}
