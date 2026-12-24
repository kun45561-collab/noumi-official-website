import type { OfficialContentSection } from './official-cms'
import { BASIC_MONTHLY_CREDITS, CREDIT_PACK, PRICING_PLANS } from './pricing-plans'
import { OFFICIAL_PRODUCT_AUTH_TARGET_PATH, OFFICIAL_PRODUCT_AUTH_URL } from './official-site'

/** 套餐卡片的视觉预设 */
export type PricingPlanTone = 'featured' | 'standard'

/** 套餐徽标图标预设 */
export type PricingBadgeIcon = 'bolt' | 'flame' | 'none' | 'star'

/** 套餐计费类型 */
export type PricingPlanMode = 'free' | 'paid'

/** CTA 按钮样式 */
export type PricingCtaStyle = 'default' | 'primary'

/** 套餐 CTA */
export type PricingCta = {
  /** 按钮文案 */
  label: string
  /** 跳转地址 */
  href: string
  /** 按钮样式 */
  style: PricingCtaStyle
  /** 埋点 cta_id；留空则不输出 data-analytics 属性 */
  analyticsId?: string
  /** 埋点目标路径，默认 /auth */
  targetPath?: string
}

/** 套餐权益条目 */
export type PricingBenefit = {
  /** 高亮前缀（如数量） */
  lead?: string
  /** 说明文字 */
  text: string
  /** 弱化显示（未包含项） */
  muted: boolean
}

/** 套餐卡片 */
export type PricingPlan = {
  /** 稳定标识，用于 {plan.<key>.<field>} 文案变量 */
  key: string
  /** 套餐名称 */
  name: string
  /** 视觉预设 */
  tone: PricingPlanTone
  /** 徽标文案 */
  badgeLabel?: string
  /** 徽标图标 */
  badgeIcon: PricingBadgeIcon
  /** 一句话用途 */
  purpose?: string
  /** 免费或付费 */
  pricingMode: PricingPlanMode
  /** 免费套餐金额文案 */
  freeLabel?: string
  /** 月付价格（不含 $） */
  monthlyPrice?: string
  /** 年付折后月价（不含 $） */
  yearlyPrice?: string
  /** 年付总价（不含 $） */
  yearlyTotal?: string
  /** 年付节省金额（不含 $） */
  yearlySaving?: string
  /** 价格单位 */
  unit?: string
  /** 免费套餐计费说明 */
  freeNote?: string
  /** 月付计费说明 */
  monthlyNote?: string
  /** 权益标题 */
  benefitsTitle?: string
  /** 权益列表 */
  benefits: PricingBenefit[]
  /** 行动按钮 */
  cta: PricingCta
}

/** 积分包区块 */
export type PricingCreditPack = {
  /** 是否展示 */
  enabled: boolean
  /** 角标 */
  eyebrow?: string
  /** 标题 */
  title?: string
  /** 说明，支持 {credits} / {price} 变量 */
  description?: string
  /** 积分数量，用于 {credits} */
  credits?: number
  /** 价格，用于 {price} */
  price?: string
  /** 按钮 */
  cta: PricingCta
}

/** 企业版图标预设 */
export type PricingEnterpriseIcon = 'grid' | 'shield' | 'users'

/** 企业版分组 */
export type PricingEnterpriseGroup = {
  /** 分组标题 */
  title: string
  /** 图标预设 */
  icon: PricingEnterpriseIcon
  /** 条目 */
  items: string[]
}

/** 企业版区块 */
export type PricingEnterprise = {
  /** 是否展示 */
  enabled: boolean
  /** 角标 */
  eyebrow?: string
  /** 标题 */
  title?: string
  /** 说明 */
  description?: string
  /** 联系按钮文案 */
  contactLabel?: string
  /** 联系按钮地址 */
  contactHref?: string
  /** 联系按钮埋点 cta_id */
  contactAnalyticsId?: string
  /** 能力分组 */
  groups: PricingEnterpriseGroup[]
}

/** 页面头部 */
export type PricingIntro = {
  /** 角标 */
  eyebrow?: string
  /** H1 */
  title?: string
  /** 首屏说明 */
  description?: string
}

/** 计费周期切换 */
export type PricingBilling = {
  /** 是否显示切换开关 */
  showToggle: boolean
  /** 默认周期 */
  defaultPeriod: 'monthly' | 'yearly'
  /** 月付按钮文案 */
  monthlyLabel: string
  /** 年付按钮文案 */
  yearlyLabel: string
  /** 年付折扣标签 */
  discountTag?: string
  /** 月付播报文案 */
  monthlyAnnouncement: string
  /** 年付播报文案 */
  yearlyAnnouncement: string
}

/** 页面样式与布局预设 */
export type PricingLayout = {
  /** 强调色预设 */
  accent: 'brand' | 'cobalt'
  /** 页面底色预设 */
  background: 'cream' | 'paper' | 'white'
  /** 卡片样式预设 */
  cardStyle: 'bordered' | 'elevated' | 'flat'
  /** 卡片圆角预设 */
  cardRadius: 'rounded' | 'sharp' | 'soft'
  /** 内容密度预设 */
  density: 'comfortable' | 'compact'
  /** 套餐列数预设 */
  planColumns: 'auto' | 'three' | 'two'
}

/** FAQ 条目 */
export type PricingFaq = {
  /** 问题 */
  question: string
  /** 回答，支持文案变量 */
  answer: string
}

/** Pricing 页视图 */
export type PricingPageView = {
  /** CMS 是否已有已发布内容；false 时前台使用默认视图 */
  configured: boolean
  /** SEO 标题 */
  metaTitle?: string
  /** SEO 描述 */
  metaDescription?: string
  /** 分享图地址 */
  ogImageUrl?: string
  /** 页面头部 */
  intro: PricingIntro
  /** 计费周期切换 */
  billing: PricingBilling
  /** 样式与布局预设 */
  layout: PricingLayout
  /** 套餐卡片 */
  plans: PricingPlan[]
  /** 积分包 */
  creditPack: PricingCreditPack
  /** 企业版 */
  enterprise: PricingEnterprise
  /** FAQ 标题 */
  faqTitle?: string
  /** FAQ 条目 */
  faqs: PricingFaq[]
  /** 额外内容分节；使用 slotKey 控制插入位置 */
  sections: OfficialContentSection[]
}

/** 默认文案变量解析规则 */
const PRICING_TOKEN_PATTERN =
  /\{(credits|price)\}|\{plan\.([a-z0-9-]+)\.(name|monthly|yearly|total|saving)\}/gi

/** 默认 CTA 链接 */
const PRODUCT_CTA_HREF = OFFICIAL_PRODUCT_AUTH_URL
/** 默认 CTA 目标路径 */
const PRODUCT_CTA_TARGET = OFFICIAL_PRODUCT_AUTH_TARGET_PATH

/**
 * 带美元符号格式化价格。
 * @param value 价格文本，例如 14.99
 * @returns 展示文本，例如 $14.99
 */
function money(value?: string): string {
  const text = value?.trim()
  return text ? `$${text}` : ''
}

/**
 * 解析 pricing 文案变量。
 * 支持 {credits}、{price}、{plan.<key>.name|monthly|yearly|total|saving}。
 * 未知变量按原样保留，避免静默丢字。
 * @param text 原始文案
 * @param view 页面视图
 * @returns 替换后的文案
 */
export function applyPricingTokens(text: string | undefined, view: PricingPageView): string {
  const source = text?.trim()
  if (!source) return ''
  return source.replace(
    PRICING_TOKEN_PATTERN,
    (match, simple: string | undefined, planKey: string | undefined, field: string | undefined) => {
      const token = simple?.toLowerCase()
      if (token === 'credits') {
        return typeof view.creditPack.credits === 'number'
          ? view.creditPack.credits.toLocaleString('en-US')
          : match
      }
      if (token === 'price') {
        return view.creditPack.price ? money(view.creditPack.price) : match
      }
      const plan = view.plans.find((item) => item.key.toLowerCase() === planKey?.toLowerCase())
      if (!plan) return match
      const amount =
        field === 'name'
          ? plan.name
          : field === 'monthly'
            ? money(plan.monthlyPrice)
            : field === 'yearly'
              ? money(plan.yearlyPrice)
              : field === 'total'
                ? money(plan.yearlyTotal)
                : money(plan.yearlySaving)
      return amount || match
    },
  )
}

/**
 * 根据套餐视图生成结构化数据 Offer。
 * @param view 页面视图
 * @returns Offer 列表
 */
export function buildPricingOffers(view: PricingPageView): Array<Record<string, unknown>> {
  const offers: Array<Record<string, unknown>> = []
  for (const plan of view.plans) {
    if (!plan.name) continue
    if (plan.pricingMode === 'free') {
      offers.push({
        '@type': 'Offer',
        name: plan.name,
        price: '0',
        priceCurrency: 'USD',
        ...(plan.purpose ? { description: plan.purpose } : {}),
      })
      continue
    }
    const yearlyTotal = plan.yearlyTotal?.trim()
    const monthlyPrice = plan.monthlyPrice?.trim()
    if (yearlyTotal) {
      offers.push({
        '@type': 'Offer',
        name: plan.name,
        price: yearlyTotal,
        priceCurrency: 'USD',
        priceSpecification: {
          '@type': 'UnitPriceSpecification',
          price: yearlyTotal,
          priceCurrency: 'USD',
          billingDuration: { '@type': 'QuantitativeValue', value: 1, unitCode: 'ANN' },
        },
      })
      continue
    }
    if (monthlyPrice) {
      offers.push({
        '@type': 'Offer',
        name: plan.name,
        price: monthlyPrice,
        priceCurrency: 'USD',
        priceSpecification: {
          '@type': 'UnitPriceSpecification',
          price: monthlyPrice,
          priceCurrency: 'USD',
          billingDuration: { '@type': 'QuantitativeValue', value: 1, unitCode: 'MON' },
        },
      })
    }
  }
  return offers
}

/** 默认样式预设 */
export const DEFAULT_PRICING_LAYOUT: PricingLayout = {
  accent: 'cobalt',
  background: 'paper',
  cardStyle: 'bordered',
  cardRadius: 'rounded',
  density: 'comfortable',
  planColumns: 'auto',
}

/**
 * 默认 pricing 视图；CMS 尚无已发布内容时前台与迁移初始一致。
 */
export const DEFAULT_PRICING_VIEW: PricingPageView = {
  configured: true,
  metaTitle: undefined,
  metaDescription: undefined,
  intro: {
    eyebrow: 'Plans & pricing',
    title: 'Choose your Noumi plan',
  },
  billing: {
    showToggle: true,
    defaultPeriod: 'yearly',
    monthlyLabel: 'Monthly',
    yearlyLabel: 'Yearly',
    discountTag: 'Save 17%',
    monthlyAnnouncement: 'Monthly billing selected',
    yearlyAnnouncement: 'Yearly billing selected',
  },
  layout: DEFAULT_PRICING_LAYOUT,
  plans: [
    {
      key: 'basic',
      name: 'Basic',
      tone: 'standard',
      badgeIcon: 'none',
      purpose: 'For getting started with Noumi.',
      pricingMode: 'free',
      freeLabel: 'Free',
      freeNote: 'No credit card required',
      benefitsTitle: 'Included in Basic',
      benefits: [
        { lead: String(BASIC_MONTHLY_CREDITS), text: 'credits / month', muted: false },
        { text: 'Basic AI models', muted: false },
        { text: '1 Light System', muted: false },
        { text: '1 CPU / 2 GB memory', muted: false },
        { text: '5 GB File Storage', muted: false },
        { text: '0 team seats included', muted: true },
      ],
      cta: {
        label: 'Get started free',
        href: PRODUCT_CTA_HREF,
        style: 'default',
        analyticsId: 'pricing_basic_get_started',
        targetPath: PRODUCT_CTA_TARGET,
      },
    },
    {
      key: 'pro',
      name: PRICING_PLANS.pro.name,
      tone: 'featured',
      badgeLabel: 'Most popular',
      badgeIcon: 'flame',
      purpose: 'For more room to create and work.',
      pricingMode: 'paid',
      monthlyPrice: PRICING_PLANS.pro.monthly,
      yearlyPrice: PRICING_PLANS.pro.yearly,
      yearlyTotal: PRICING_PLANS.pro.total,
      yearlySaving: PRICING_PLANS.pro.saving,
      unit: '/ month',
      monthlyNote: 'Billed monthly',
      benefitsTitle: 'Included in Pro',
      benefits: [
        { lead: '2,000', text: 'credits / month', muted: false },
        { lead: 'Advanced AI models', text: '', muted: false },
        { text: '2 Light Systems', muted: false },
        { text: '2 CPUs / 4 GB memory', muted: false },
        { text: '10 GB File Storage', muted: false },
        { text: '0 team seats included', muted: true },
      ],
      cta: {
        label: 'Get started',
        href: PRODUCT_CTA_HREF,
        style: 'primary',
        analyticsId: 'pricing_pro_get_started',
        targetPath: PRODUCT_CTA_TARGET,
      },
    },
    {
      key: 'max',
      name: PRICING_PLANS.max.name,
      tone: 'standard',
      badgeIcon: 'none',
      purpose: 'For higher usage and a small team.',
      pricingMode: 'paid',
      monthlyPrice: PRICING_PLANS.max.monthly,
      yearlyPrice: PRICING_PLANS.max.yearly,
      yearlyTotal: PRICING_PLANS.max.total,
      yearlySaving: PRICING_PLANS.max.saving,
      unit: '/ month',
      monthlyNote: 'Billed monthly',
      benefitsTitle: 'Included in Max',
      benefits: [
        { lead: '10,000', text: 'credits / month', muted: false },
        { lead: 'Advanced AI models', text: '', muted: false },
        { text: '5 Light Systems', muted: false },
        { text: '2 CPUs / 4 GB memory', muted: false },
        { text: '20 GB File Storage', muted: false },
        { text: '5 team seats included', muted: false },
      ],
      cta: {
        label: 'Get started',
        href: PRODUCT_CTA_HREF,
        style: 'default',
        analyticsId: 'pricing_max_get_started',
        targetPath: PRODUCT_CTA_TARGET,
      },
    },
  ],
  creditPack: {
    enabled: true,
    eyebrow: 'Top-ups',
    title: 'Need more credits? Add a credit pack.',
    description:
      '{credits} credits for {price}, charged once and never expiring. Credit packs add credits only: they work with the models in your current plan, and monthly credits are always used first.',
    credits: CREDIT_PACK.credits,
    price: CREDIT_PACK.price,
    cta: {
      label: 'Buy credit pack',
      href: PRODUCT_CTA_HREF,
      style: 'default',
      analyticsId: 'pricing_credit_pack_buy',
      targetPath: PRODUCT_CTA_TARGET,
    },
  },
  enterprise: {
    enabled: true,
    eyebrow: 'Enterprise',
    title: 'Bring your team into one workspace.',
    description: 'Everything in Pro, with shared work, admin controls and dedicated support.',
    contactLabel: 'Contact sales',
    contactHref: 'mailto:official@noumi.ai',
    groups: [
      {
        title: 'Work together',
        icon: 'users',
        items: ['Team seats & a shared workspace', 'Shared team memory & skills'],
      },
      {
        title: 'Manage your workspace',
        icon: 'grid',
        items: ['Admin dashboard & access controls', 'Onboarding & setup support'],
      },
      {
        title: 'Get dedicated support',
        icon: 'shield',
        items: ['Dedicated account manager', 'SLA & priority response'],
      },
    ],
  },
  faqTitle: 'Pricing FAQ',
  faqs: [
    {
      question: 'How is the yearly price calculated?',
      answer:
        'The monthly price is the yearly total divided by 12, rounded to two decimal places. The full yearly amount is charged at once: {plan.pro.total} for Pro and {plan.max.total} for Max.',
    },
    {
      question: 'Do subscriptions renew automatically?',
      answer:
        'Yes. Monthly subscriptions renew every month, and yearly subscriptions renew every year.',
    },
    {
      question: 'Can I start for free?',
      answer: `Yes. Basic includes ${BASIC_MONTHLY_CREDITS} credits per month, Basic AI models, one Light System, and 5 GB of file storage. No credit card is required to get started.`,
    },
    {
      question: 'Can I buy extra credits without changing plans?',
      answer:
        'Yes. A credit pack adds {credits} credits for {price} as a one-time payment. Packs never expire, work with the models in your current plan, and are used after your monthly credits.',
    },
    {
      question: 'What’s included with Enterprise?',
      answer:
        'Enterprise includes everything in Pro, plus team seats and a shared workspace, shared memory and skills, admin and access controls, onboarding and setup support, a dedicated account manager, and an SLA with priority response.',
    },
  ],
  sections: [],
}
