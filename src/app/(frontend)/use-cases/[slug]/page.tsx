import { createManagedMetadata } from '@/lib/site/managed-settings'
import { notFound } from 'next/navigation'
import { PrototypePage } from '@/components/site/prototype/PrototypePage'
import { getPrototypePage, prototypeMetadata } from '@/lib/site/prototype/pages'

import { OfficialContentSections } from '@/components/site/official/OfficialContentSections'
import { replaceLegacyTrialCtas } from '@/lib/site/legacy-trial-cta'
import { OfficialRawHtml } from '@/components/site/official/OfficialRawHtml'
import { OfficialUseCaseWorkflow } from '@/components/site/official/OfficialUseCaseWorkflow'
import { getOfficialUseCasePage } from '@/lib/site/official-cms'

import '../../prototype-pages.css'
import styles from './use-case.module.css'

/**
 * Use case 路由参数
 */
type UseCasePageProps = {
  /** 动态参数 */
  params: Promise<{ slug: string }>
}

/**
 * 生成 metadata
 * @param props 路由参数
 * @returns metadata
 */
export async function generateMetadata(props: UseCasePageProps) {
  const { slug } = await props.params
  if (getPrototypePage(`/use-cases/${slug}`)) return prototypeMetadata(`/use-cases/${slug}`)
  const page = await getOfficialUseCasePage(slug)

  if (!page) {
    return {}
  }

  return createManagedMetadata({
    title: page.metaTitle || page.heroTitle || page.navigationLabel,
    description: page.metaDescription || page.heroDescription || '',
    image: page.ogImage?.url,
    pathname: `/use-cases/${page.slug}`,
  })
}

/**
 * Use case 页面
 * @param props 路由参数
 * @returns 页面内容
 */
export default async function UseCaseDetailPage(props: UseCasePageProps) {
  const { slug } = await props.params
  if (getPrototypePage(`/use-cases/${slug}`)) return <PrototypePage route={`/use-cases/${slug}`} />
  const page = await getOfficialUseCasePage(slug)

  if (!page) {
    notFound()
  }

  if (page.renderMode === 'html') {
    let html = replaceLegacyTrialCtas(page.htmlContent || '', 'use_case')
    if (slug === 'journalist') {
      html = html
        .replace('<h1 id="j-h1">Journalist</h1>', '<h1 id="j-h1">Turn reporting notes into a story draft</h1>')
        .replace('Noumi internalizes your style and masters your beats, so you can focus on the story — not the setup.', 'For journalists, Noumi organizes interviews and reporting notes, flags conflicting accounts and drafts a story in your publication\'s style.')
        .replace('<section class="cta-band"', '<div role="navigation" class="reporting-links" aria-label="Reporting resources"><a href="/features/persistent-memory">Organize sources</a><a href="/features/self-evolving-skills">Reuse editorial standards</a><a href="/security">Review data security</a></div><section class="cta-band"')
    }
    return (
      <div className={slug === 'journalist' ? 'page-body ' + styles.reporting : 'page-body'}>
        <OfficialRawHtml html={html} />
      </div>
    )
  }

  return (
    <div className={`${styles.useCasePage} page-body`}>
      <section aria-labelledby={`${page.slug}-h1`} className={styles.roleHero}>
        <div className={`${styles.roleHeroText} reveal`}>
          {page.heroEyebrow ? <span className="sec-label">{page.heroEyebrow}</span> : null}
          {page.heroTitle ? <h1 id={`${page.slug}-h1`}>{page.heroTitle}</h1> : null}
          {page.heroDescription ? (
            <p className={styles.roleAdvantage}>{page.heroDescription}</p>
          ) : null}
          {page.painPoints.length > 0 ? (
            <ul className={styles.painList}>
              {page.painPoints.map((point) => (
                <li key={point}>{point}</li>
              ))}
            </ul>
          ) : null}
          {page.heroPrimaryCta ? (
            <a className="btn-fill" href={page.heroPrimaryCta.href}>
              {page.heroPrimaryCta.label}
            </a>
          ) : null}
        </div>
        <div
          aria-label={`${page.navigationLabel} preview`}
          className={`${styles.roleHeroVisual} reveal d2`}
          role="img"
        >
          <div className={`${styles.roleWindow} ${styles.windowBack}`}>
            <div className={styles.windowLabel}>Captured context</div>
            {page.painPoints.slice(0, 3).map((point) => (
              <div className={styles.rawItem} key={point}>
                {point}
              </div>
            ))}
          </div>
          <div className={`${styles.roleWindow} ${styles.windowFront}`}>
            <div className={styles.windowLabel}>Noumi workspace</div>
            <div className={styles.rawItem}>
              {page.heroLead || page.workflowDescription || page.heroDescription || ''}
            </div>
            {page.workflowSteps.slice(0, 2).map((step) => (
              <div className={styles.rawItem} key={step.title}>
                {step.title}
              </div>
            ))}
          </div>
        </div>
      </section>

      {page.workflowSteps.length > 0 ? (
        <section aria-labelledby={`${page.slug}-workflow-h2`} className={styles.workflowSection}>
          <div className={styles.workflowInner}>
            <div className={`${styles.workflowTitle} reveal`}>
              {page.workflowEyebrow ? (
                <span className="sec-label">{page.workflowEyebrow}</span>
              ) : null}
              {page.workflowTitle ? (
                <h2 id={`${page.slug}-workflow-h2`}>{page.workflowTitle}</h2>
              ) : null}
              {page.workflowDescription ? <p>{page.workflowDescription}</p> : null}
            </div>
            <OfficialUseCaseWorkflow steps={page.workflowSteps} />
          </div>
        </section>
      ) : null}

      {page.testimonials.length > 0 ? (
        <section aria-labelledby={`${page.slug}-testimonials-h`} className={styles.testimonials}>
          <div className={styles.testimonialsInner}>
            <div className={`${styles.testimonialsHead} reveal`}>
              {page.testimonialsEyebrow ? (
                <span className="sec-label">{page.testimonialsEyebrow}</span>
              ) : null}
              {page.testimonialsTitle ? (
                <h2 id={`${page.slug}-testimonials-h`}>{page.testimonialsTitle}</h2>
              ) : null}
              {page.testimonialsDescription ? <p>{page.testimonialsDescription}</p> : null}
            </div>
            <div className={styles.testimonialsGrid}>
              {page.testimonials.map((item) => (
                <article className={styles.testimonialCard} key={`${item.name}-${item.role}`}>
                  <div className={styles.stars}>★★★★★</div>
                  <p className={styles.quote}>{item.quote}</p>
                  <div className={styles.author}>
                    <div className={styles.avatar}>
                      {item.avatar?.url ? <img alt={item.name} src={item.avatar.url} /> : null}
                    </div>
                    <div>
                      <div className={styles.name}>{item.name}</div>
                      <div className={styles.role}>{item.role}</div>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>
      ) : null}

      <OfficialContentSections sections={page.sections} />

      {page.ctaButton && page.ctaTitle ? (
        <section aria-labelledby={`${page.slug}-cta`} className="cta-band official-cta-band">
          {page.ctaEyebrow ? <span className="sec-label reveal">{page.ctaEyebrow}</span> : null}
          <h2 className="reveal" id={`${page.slug}-cta`}>
            {page.ctaTitle}
          </h2>
          {page.ctaDescription ? <p className="reveal d1">{page.ctaDescription}</p> : null}
          <a className="btn-cream official-cta-button reveal d2" href={page.ctaButton.href}>
            {page.ctaButton.label}
          </a>
        </section>
      ) : null}
    </div>
  )
}
