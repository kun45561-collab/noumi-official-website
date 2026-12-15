import { IconArrow, IconExternal } from '@/components/site/free-library/icons'
import { getCompareSeed } from '@/lib/site/compare-content'
import {
  OFFICIAL_PRODUCT_AUTH_URL,
  OFFICIAL_PRODUCT_AUTH_TARGET_PATH,
} from '@/lib/site/official-site'
import '@/components/site/library-chrome.css'
import '@/components/site/free-library/free-library.css'
import styles from './hero.module.css'

const featured = ['chatgpt', 'claude', 'gemini', 'notion', 'loopio', 'gamma']

export function ComparisonHero() {
  return (
    <div className={'fl-page fl-catalogue ' + styles.intro}>
      <header className="fl-hero">
        <div className="fl-aura" aria-hidden="true" />
        <div className={'fl-shell fl-hero-grid ' + styles.grid}>
          <div className="fl-hero-copy">
            <h1>Compare AI for solution consultants.</h1>
            <p className="fl-lead">
              See how Noumi and other AI tools fit your workflow, from reviewing RFP requirements to
              writing the final proposal.
            </p>
            <a
              className="fl-btn fl-btn-primary fl-library-trial"
              href={OFFICIAL_PRODUCT_AUTH_URL}
              data-analytics-event="official_cta_clicked"
              data-analytics-placement="hero"
              data-analytics-cta-id="compare_hero_try_free"
              data-analytics-target-path={OFFICIAL_PRODUCT_AUTH_TARGET_PATH}
            >
              Try Noumi Free <IconArrow size={18} />
            </a>
          </div>
          <nav className={styles.wall} aria-label="Featured comparisons">
            {featured.map((key) => {
              const product = getCompareSeed('noumi-vs-' + key)
              if (!product?.logo) return null
              return (
                <a key={product.slug} href={'/compare/' + product.slug} className={styles.card}>
                  <span className={styles.pair} aria-hidden="true">
                    <img src="/compare-pages/assets/logo.svg" alt="" width="44" height="44" />
                    <img src={product.logo} alt="" width="44" height="44" />
                    <IconExternal size={24} />
                  </span>
                  <span>
                    Noumi <span className={styles.vs}>vs</span> {product.competitor}
                  </span>
                </a>
              )
            })}
          </nav>
        </div>
      </header>
    </div>
  )
}
