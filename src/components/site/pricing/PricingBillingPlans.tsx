'use client'

import type { CSSProperties } from 'react'
import { useState } from 'react'

import type { PricingBadgeIcon, PricingBilling, PricingPlan } from '@/lib/site/pricing-page'

/**
 * 套餐徽标图标预设。
 * @param props.icon 图标预设
 * @returns 图标节点
 */
function PlanBadgeIcon({ icon }: { icon: PricingBadgeIcon }) {
  if (icon === 'none') return null
  const path =
    icon === 'star'
      ? 'M12 2.6l2.9 5.9 6.5.9-4.7 4.6 1.1 6.4L12 17.4l-5.8 3 1.1-6.4L2.6 9.4l6.5-.9z'
      : icon === 'bolt'
        ? 'M13 2 4 14h6l-1 8 9-12h-6z'
        : 'M13 2c.6 3.9-1.2 5.6-3.1 7.6C8.6 8.9 8 7.7 8 6.5 5.6 9.1 4 11.7 4 15a8 8 0 0 0 16 0c0-4.8-2.7-9.3-7-13ZM12 12c-.1 1.8-2.5 2.8-2.5 5a2.5 2.5 0 0 0 5 0c0-1.8-1-3.4-2.5-5Z'
  return (
    <svg className="popular-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path fill="currentColor" fillRule="evenodd" d={path} clipRule="evenodd" />
    </svg>
  )
}

/**
 * 套餐卡片价格区。
 * @param props.plan 套餐
 * @param props.yearly 是否年付
 * @returns 价格区节点
 */
function PlanPriceArea({ plan, yearly }: { plan: PricingPlan; yearly: boolean }) {
  if (plan.pricingMode === 'free') {
    return (
      <div className="price-area">
        <div className="price-summary">
          <div className="price">
            <span className="amount">{plan.freeLabel}</span>
          </div>
          {plan.freeNote ? <p className="billing">{plan.freeNote}</p> : null}
        </div>
      </div>
    )
  }

  const price = yearly ? plan.yearlyPrice : plan.monthlyPrice
  const billingNote = yearly
    ? plan.yearlyTotal
      ? `$${plan.yearlyTotal} billed yearly`
      : plan.monthlyNote
    : plan.monthlyNote

  return (
    <div className="price-area">
      <div className="price-summary">
        <div className="price">
          <span className="amount" id={`${plan.key}-price`}>
            {price ? `$${price}` : '—'}
          </span>
          {plan.unit ? <span className="price-unit">{plan.unit}</span> : null}
        </div>
        {billingNote ? (
          <p className="billing" id={`${plan.key}-billing`}>
            {billingNote}
          </p>
        ) : null}
      </div>
      {yearly && plan.yearlySaving ? (
        <p className="savings-badge" id={`${plan.key}-saving`}>
          <span className="savings-label">Save</span>{' '}
          <span className="savings-value">
            <strong>{`$${plan.yearlySaving}`}</strong>
            <span className="savings-period"> / year</span>
          </span>
        </p>
      ) : null}
    </div>
  )
}

/**
 * 套餐卡片。
 * @param props.plan 套餐
 * @param props.yearly 是否年付
 * @returns 卡片节点
 */
function PlanCard({ plan, yearly }: { plan: PricingPlan; yearly: boolean }) {
  const classes = ['plan']
  if (plan.tone === 'featured') classes.push('featured')
  if (plan.pricingMode === 'free') classes.push('plan-free')
  const safeKey = plan.key.replace(/[^a-zA-Z0-9_-]/g, '')
  if (safeKey) classes.push(`plan-${safeKey}`)
  const analytics = plan.cta.analyticsId

  return (
    <article className={classes.join(' ')}>
      <div className="plan-label">
        <h2>{plan.name}</h2>
        {plan.badgeLabel ? (
          <span className="plan-badge">
            <PlanBadgeIcon icon={plan.badgeIcon} />
            {plan.badgeLabel}
          </span>
        ) : null}
      </div>
      {plan.purpose ? <p className="purpose">{plan.purpose}</p> : null}
      <PlanPriceArea plan={plan} yearly={yearly} />
      <div className="action-wrap">
        <a
          className={`cta${plan.cta.style === 'primary' ? ' primary' : ''}`}
          data-analytics-cta-id={analytics || undefined}
          data-analytics-event={analytics ? 'official_cta_clicked' : undefined}
          data-analytics-placement={analytics ? 'content' : undefined}
          data-analytics-target-path={analytics ? plan.cta.targetPath || '/auth' : undefined}
          href={plan.cta.href}
        >
          {plan.cta.label}
          {plan.cta.style === 'primary' ? (
            <svg width="17" height="17" aria-hidden="true">
              <use href="#arrow" />
            </svg>
          ) : null}
        </a>
      </div>
      {plan.benefits.length > 0 ? (
        <div className="benefits">
          {plan.benefitsTitle ? <h3>{plan.benefitsTitle}</h3> : null}
          <ul>
            {plan.benefits.map((benefit, index) => (
              <li
                key={`${plan.key}-${index}`}
                className={benefit.muted ? 'muted-feature' : undefined}
              >
                {benefit.muted ? (
                  <span
                    className="check"
                    aria-hidden="true"
                    style={{
                      display: 'block',
                      textAlign: 'center',
                      fontSize: '20px',
                      lineHeight: '20px',
                    }}
                  >
                    −
                  </span>
                ) : (
                  <svg className="check" aria-hidden="true">
                    <use href="#check" />
                  </svg>
                )}
                <span>
                  {benefit.lead ? <span className="quantity">{benefit.lead}</span> : null}
                  {benefit.lead && benefit.text ? ' ' : null}
                  {benefit.text}
                </span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </article>
  )
}

/**
 * 计费周期切换 + 套餐卡片列表。
 * @param props.billing 切换文案配置
 * @param props.plans 套餐列表
 * @param props.columns 桌面端列数
 * @returns 交互区块节点
 */
export function PricingBillingPlans(props: {
  billing: PricingBilling
  plans: PricingPlan[]
  columns: number
}) {
  const { billing, plans, columns } = props
  const [period, setPeriod] = useState<'monthly' | 'yearly'>(billing.defaultPeriod)
  const yearly = period === 'yearly'

  return (
    <>
      {billing.showToggle ? (
        <div className="billing-control">
          <div className="switch" role="group" aria-label="Billing period">
            <button
              type="button"
              data-period="monthly"
              aria-pressed={!yearly}
              onClick={() => setPeriod('monthly')}
            >
              {billing.monthlyLabel}
            </button>
            <button
              type="button"
              data-period="yearly"
              aria-pressed={yearly}
              onClick={() => setPeriod('yearly')}
            >
              {billing.yearlyLabel}{' '}
              {billing.discountTag ? (
                <span className="discount-tag">{billing.discountTag}</span>
              ) : null}
            </button>
          </div>
        </div>
      ) : null}
      <div id="billing-announcement" className="sr-only" role="status" aria-live="polite">
        {yearly ? billing.yearlyAnnouncement : billing.monthlyAnnouncement}
      </div>
      <section
        className="cards"
        aria-label="Available plans"
        style={{ '--pricing-cols': columns } as CSSProperties}
      >
        {plans.map((plan) => (
          <PlanCard key={plan.key} plan={plan} yearly={yearly} />
        ))}
      </section>
    </>
  )
}
