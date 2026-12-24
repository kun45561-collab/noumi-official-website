import { NextSteps } from '@/components/site/NextSteps'
import { OfficialContentSections } from '@/components/site/official/OfficialContentSections'
import {
  applyPricingTokens,
  type PricingCta,
  type PricingEnterpriseIcon,
  type PricingPageView,
} from '@/lib/site/pricing-page'

import { PricingBillingPlans } from './PricingBillingPlans'

/**
 * CTA 按钮。
 * @param props.cta CTA 配置
 * @returns 链接节点
 */
function PricingCtaLink({ cta }: { cta: PricingCta }) {
  const analytics = cta.analyticsId
  return (
    <a
      className={`cta${cta.style === 'primary' ? ' primary' : ''}`}
      data-analytics-cta-id={analytics || undefined}
      data-analytics-event={analytics ? 'official_cta_clicked' : undefined}
      data-analytics-placement={analytics ? 'content' : undefined}
      data-analytics-target-path={analytics ? cta.targetPath || '/auth' : undefined}
      href={cta.href}
    >
      {cta.label}
    </a>
  )
}

/**
 * 企业版分组图标预设。
 * @param props.icon 图标预设
 * @returns 图标节点
 */
function EnterpriseIcon({ icon }: { icon: PricingEnterpriseIcon }) {
  if (icon === 'grid') {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <rect x="3" y="3" width="18" height="18" rx="3" />
        <path d="M3 10h18M10 10v11" />
      </svg>
    )
  }
  if (icon === 'shield') {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M12 3 4 6v6c0 5 8 9 8 9s8-4 8-9V6zM8 12l3 3 5-6" />
      </svg>
    )
  }
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="9" cy="7" r="3" />
      <path d="M3 21v-4a6 6 0 0 1 12 0v4M16 4a3 3 0 0 1 0 6m1 4a5 5 0 0 1 4 5v2" />
    </svg>
  )
}

/**
 * 取指定插槽的额外分节。
 * @param view 页面视图
 * @param slot 插槽名
 * @returns 分节列表
 */
function slotSections(
  view: PricingPageView,
  slot: 'after-enterprise' | 'after-faq' | 'after-plans',
) {
  if (slot === 'after-faq') {
    return view.sections.filter(
      (section) => section.slotKey !== 'after-plans' && section.slotKey !== 'after-enterprise',
    )
  }
  return view.sections.filter((section) => section.slotKey === slot)
}

/**
 * Pricing 页面内容（服务端渲染）。
 * @param props.view 页面视图
 * @returns 页面节点
 */
export function PricingPageContent({ view }: { view: PricingPageView }) {
  const columns =
    view.layout.planColumns === 'two'
      ? 2
      : view.layout.planColumns === 'three'
        ? 3
        : Math.min(Math.max(view.plans.length, 1), 3)
  const afterPlans = slotSections(view, 'after-plans')
  const afterEnterprise = slotSections(view, 'after-enterprise')
  const afterFaq = slotSections(view, 'after-faq')
  const enterpriseContactAnalytics = view.enterprise.contactAnalyticsId

  return (
    <main
      className="noumi-pricing"
      data-accent={view.layout.accent}
      data-background={view.layout.background}
      data-card-style={view.layout.cardStyle}
      data-card-radius={view.layout.cardRadius}
      data-density={view.layout.density}
    >
      <svg
        aria-hidden="true"
        style={{ position: 'absolute', width: '0', height: '0', overflow: 'hidden' }}
        xmlns="http://www.w3.org/2000/svg"
      >
        <symbol id="check" viewBox="0 0 20 20">
          <path
            d="m5 10 3.2 3.2L15 6.7"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </symbol>
        <symbol id="arrow" viewBox="0 0 20 20">
          <path
            d="M4 10h12m-5-5 5 5-5 5"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </symbol>
      </svg>

      <div className="pricing-main">
        <section className="intro" aria-labelledby="page-title">
          {view.intro.eyebrow ? <p className="eyebrow">{view.intro.eyebrow}</p> : null}
          <h1 id="page-title">{view.intro.title}</h1>
          {view.intro.description ? <p className="intro-desc">{view.intro.description}</p> : null}
        </section>

        <PricingBillingPlans billing={view.billing} plans={view.plans} columns={columns} />

        {afterPlans.length > 0 ? (
          <div className="pricing-sections">
            <OfficialContentSections sections={afterPlans} />
          </div>
        ) : null}

        {view.creditPack.enabled && (view.creditPack.title || view.creditPack.eyebrow) ? (
          <section className="credit-pack" id="credit-pack" aria-labelledby="credit-pack-title">
            <div>
              {view.creditPack.eyebrow ? (
                <p className="eyebrow">{view.creditPack.eyebrow}</p>
              ) : null}
              {view.creditPack.title ? (
                <h2 id="credit-pack-title">{view.creditPack.title}</h2>
              ) : null}
              {view.creditPack.description ? (
                <p className="credit-pack-desc">
                  {applyPricingTokens(view.creditPack.description, view)}
                </p>
              ) : null}
            </div>
            <PricingCtaLink cta={view.creditPack.cta} />
          </section>
        ) : null}

        {view.enterprise.enabled && view.enterprise.groups.length > 0 ? (
          <section className="enterprise-panel" id="enterprise" aria-labelledby="enterprise-title">
            <div className="enterprise-top">
              <div>
                {view.enterprise.eyebrow ? (
                  <p className="eyebrow">{view.enterprise.eyebrow}</p>
                ) : null}
                {view.enterprise.title ? (
                  <h2 id="enterprise-title">{view.enterprise.title}</h2>
                ) : null}
                {view.enterprise.description ? (
                  <p className="enterprise-desc">{view.enterprise.description}</p>
                ) : null}
              </div>
              <div className="enterprise-action">
                {view.enterprise.contactHref && view.enterprise.contactLabel ? (
                  <a
                    className="cta"
                    href={view.enterprise.contactHref}
                    data-analytics-cta-id={enterpriseContactAnalytics || undefined}
                    data-analytics-event={
                      enterpriseContactAnalytics ? 'official_cta_clicked' : undefined
                    }
                    data-analytics-placement={enterpriseContactAnalytics ? 'content' : undefined}
                  >
                    {view.enterprise.contactLabel} <span aria-hidden="true">↗</span>
                  </a>
                ) : null}
              </div>
            </div>
            <div className="enterprise-groups">
              {view.enterprise.groups.map((group) => (
                <div className="enterprise-group" key={group.title}>
                  <h3>
                    <EnterpriseIcon icon={group.icon} />
                    {group.title}
                  </h3>
                  <ul>
                    {group.items.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </section>
        ) : null}

        {afterEnterprise.length > 0 ? (
          <div className="pricing-sections">
            <OfficialContentSections sections={afterEnterprise} />
          </div>
        ) : null}

        {view.faqs.length > 0 ? (
          <section className="faq" aria-labelledby="faq-title">
            <h2 id="faq-title">{view.faqTitle || 'Pricing FAQ'}</h2>
            <div className="faq-list">
              {view.faqs.map((faq) => (
                <details key={faq.question}>
                  <summary>{faq.question}</summary>
                  <p>{applyPricingTokens(faq.answer, view)}</p>
                </details>
              ))}
            </div>
          </section>
        ) : null}

        {afterFaq.length > 0 ? (
          <div className="pricing-sections">
            <OfficialContentSections sections={afterFaq} />
          </div>
        ) : null}
      </div>
      <NextSteps page="pricing" />
    </main>
  )
}
