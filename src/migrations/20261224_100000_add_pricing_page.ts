import { type MigrateDownArgs, type MigrateUpArgs, sql } from '@payloadcms/db-d1-sqlite'

/** Pricing 页面主记录 ID。 */
const PRICING_PAGE_ID = 1

/** 站点支持的语言。 */
const SITE_LOCALES = ['en', 'zh'] as const

/** 默认产品入口埋点路径。 */
const PRODUCT_TARGET = '/auth'

/** 套餐初始内容类型。 */
type SeedPlan = {
  key: string
  name: string
  tone: 'featured' | 'standard'
  badgeLabel: string | null
  badgeIcon: string
  purpose: string
  pricingMode: 'free' | 'paid'
  freeLabel: string | null
  monthlyPrice: string | null
  yearlyPrice: string | null
  yearlyTotal: string | null
  yearlySaving: string | null
  unit: string
  freeNote: string | null
  monthlyNote: string | null
  benefitsTitle: string
  benefits: Array<{ lead: string | null; text: string; muted: boolean }>
  ctaLabel: string
  ctaStyle: 'default' | 'primary'
  ctaAnalyticsId: string
}

/** 套餐初始内容。 */
const PLAN_SEED: SeedPlan[] = [
  {
    key: 'basic',
    name: 'Basic',
    tone: 'standard',
    badgeLabel: null,
    badgeIcon: 'none',
    purpose: 'For getting started with Noumi.',
    pricingMode: 'free',
    freeLabel: 'Free',
    monthlyPrice: null,
    yearlyPrice: null,
    yearlyTotal: null,
    yearlySaving: null,
    unit: '/ month',
    freeNote: 'No credit card required',
    monthlyNote: null,
    benefitsTitle: 'Included in Basic',
    benefits: [
      { lead: '500', text: 'credits / month', muted: false },
      { lead: 'Basic AI models', text: '', muted: false },
      { lead: null, text: '1 Light System', muted: false },
      { lead: null, text: '1 CPU / 2 GB memory', muted: false },
      { lead: null, text: '5 GB File Storage', muted: false },
      { lead: null, text: '0 team seats included', muted: true },
    ],
    ctaLabel: 'Get started free',
    ctaStyle: 'default',
    ctaAnalyticsId: 'pricing_basic_get_started',
  },
  {
    key: 'pro',
    name: 'Pro',
    tone: 'featured',
    badgeLabel: 'Most popular',
    badgeIcon: 'flame',
    purpose: 'For more room to create and work.',
    pricingMode: 'paid',
    freeLabel: null,
    monthlyPrice: '14.99',
    yearlyPrice: '12.50',
    yearlyTotal: '149.99',
    yearlySaving: '29.89',
    unit: '/ month',
    freeNote: null,
    monthlyNote: 'Billed monthly',
    benefitsTitle: 'Included in Pro',
    benefits: [
      { lead: '2,000', text: 'credits / month', muted: false },
      { lead: 'Advanced AI models', text: '', muted: false },
      { lead: null, text: '2 Light Systems', muted: false },
      { lead: null, text: '2 CPUs / 4 GB memory', muted: false },
      { lead: null, text: '10 GB File Storage', muted: false },
      { lead: null, text: '0 team seats included', muted: true },
    ],
    ctaLabel: 'Get started',
    ctaStyle: 'primary',
    ctaAnalyticsId: 'pricing_pro_get_started',
  },
  {
    key: 'max',
    name: 'Max',
    tone: 'standard',
    badgeLabel: null,
    badgeIcon: 'none',
    purpose: 'For higher usage and a small team.',
    pricingMode: 'paid',
    freeLabel: null,
    monthlyPrice: '79.99',
    yearlyPrice: '66.67',
    yearlyTotal: '799.99',
    yearlySaving: '159.89',
    unit: '/ month',
    freeNote: null,
    monthlyNote: 'Billed monthly',
    benefitsTitle: 'Included in Max',
    benefits: [
      { lead: '10,000', text: 'credits / month', muted: false },
      { lead: 'Advanced AI models', text: '', muted: false },
      { lead: null, text: '5 Light Systems', muted: false },
      { lead: null, text: '2 CPUs / 4 GB memory', muted: false },
      { lead: null, text: '20 GB File Storage', muted: false },
      { lead: null, text: '5 team seats included', muted: false },
    ],
    ctaLabel: 'Get started',
    ctaStyle: 'default',
    ctaAnalyticsId: 'pricing_max_get_started',
  },
]

/** 企业版分组初始内容。 */
const ENTERPRISE_GROUPS = [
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
] as const

/** FAQ 初始内容。 */
const FAQ_SEED = [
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
    answer:
      'Yes. Basic includes 500 credits per month, Basic AI models, one Light System, and 5 GB of file storage. No credit card is required to get started.',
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
] as const

/**
 * 为本地化数组表创建常规索引。
 * @param db 数据库连接
 * @param table 表名
 * @param options.path 是否包含 _path 索引
 */
async function addArrayIndexes(
  db: MigrateUpArgs['db'],
  table: string,
  options: { path?: boolean } = {},
): Promise<void> {
  await db.run(sql.raw(`CREATE INDEX IF NOT EXISTS ${table}_order_idx ON ${table} (_order)`))
  await db.run(
    sql.raw(`CREATE INDEX IF NOT EXISTS ${table}_parent_id_idx ON ${table} (_parent_id)`),
  )
  if (options.path) {
    await db.run(sql.raw(`CREATE INDEX IF NOT EXISTS ${table}_path_idx ON ${table} (_path)`))
  }
  await db.run(sql.raw(`CREATE INDEX IF NOT EXISTS ${table}_locale_idx ON ${table} (_locale)`))
}

/**
 * 创建 Pricing 页面所需表结构。
 * @param db 数据库连接
 */
async function createPricingTables(db: MigrateUpArgs['db']): Promise<void> {
  await db.run(sql`CREATE TABLE IF NOT EXISTS pricing_page (
    id integer PRIMARY KEY NOT NULL,
    _status text DEFAULT 'draft',
    updated_at text,
    created_at text,
    layout_accent text DEFAULT 'cobalt',
    layout_background text DEFAULT 'paper',
    layout_card_style text DEFAULT 'bordered',
    layout_card_radius text DEFAULT 'rounded',
    layout_density text DEFAULT 'comfortable',
    layout_plan_columns text DEFAULT 'auto'
  )`)
  await db.run(sql`CREATE INDEX IF NOT EXISTS pricing_page__status_idx ON pricing_page (_status)`)

  await db.run(sql`CREATE TABLE IF NOT EXISTS pricing_page_locales (
    meta_title text,
    meta_description text,
    og_image_id integer,
    intro_eyebrow text,
    intro_title text,
    intro_description text,
    billing_show_toggle integer DEFAULT 1,
    billing_default_period text DEFAULT 'yearly',
    billing_monthly_label text,
    billing_yearly_label text,
    billing_discount_tag text,
    billing_monthly_announcement text,
    billing_yearly_announcement text,
    credit_pack_enabled integer DEFAULT 1,
    credit_pack_eyebrow text,
    credit_pack_title text,
    credit_pack_description text,
    credit_pack_credits numeric,
    credit_pack_price text,
    credit_pack_cta_label text,
    credit_pack_cta_href text,
    credit_pack_cta_style text DEFAULT 'default',
    credit_pack_cta_analytics_id text,
    credit_pack_cta_target_path text,
    enterprise_enabled integer DEFAULT 1,
    enterprise_eyebrow text,
    enterprise_title text,
    enterprise_description text,
    enterprise_contact_label text,
    enterprise_contact_href text,
    enterprise_contact_analytics_id text,
    faq_title text,
    id integer PRIMARY KEY NOT NULL,
    _locale text NOT NULL,
    _parent_id integer NOT NULL,
    FOREIGN KEY (og_image_id) REFERENCES media(id) ON UPDATE no action ON DELETE set null,
    FOREIGN KEY (_parent_id) REFERENCES pricing_page(id) ON UPDATE no action ON DELETE cascade
  )`)
  await db.run(
    sql`CREATE INDEX IF NOT EXISTS pricing_page_og_image_idx ON pricing_page_locales (og_image_id, _locale)`,
  )
  await db.run(
    sql`CREATE UNIQUE INDEX IF NOT EXISTS pricing_page_locales_locale_parent_id_unique ON pricing_page_locales (_locale, _parent_id)`,
  )

  await db.run(sql`CREATE TABLE IF NOT EXISTS pricing_page_plans (
    _order integer NOT NULL,
    _parent_id integer NOT NULL,
    _locale text NOT NULL,
    id text PRIMARY KEY NOT NULL,
    plan_key text,
    name text,
    tone text DEFAULT 'standard',
    badge_label text,
    badge_icon text DEFAULT 'none',
    purpose text,
    pricing_mode text DEFAULT 'paid',
    free_label text,
    monthly_price text,
    yearly_price text,
    yearly_total text,
    yearly_saving text,
    unit text,
    free_note text,
    monthly_note text,
    benefits_title text,
    cta_label text,
    cta_href text,
    cta_style text DEFAULT 'default',
    cta_analytics_id text,
    cta_target_path text,
    FOREIGN KEY (_parent_id) REFERENCES pricing_page(id) ON UPDATE no action ON DELETE cascade
  )`)
  await addArrayIndexes(db, 'pricing_page_plans')

  await db.run(sql`CREATE TABLE IF NOT EXISTS pricing_page_plans_benefits (
    _order integer NOT NULL,
    _parent_id text NOT NULL,
    _locale text NOT NULL,
    id text PRIMARY KEY NOT NULL,
    lead text,
    text text,
    muted integer DEFAULT 0,
    FOREIGN KEY (_parent_id) REFERENCES pricing_page_plans(id) ON UPDATE no action ON DELETE cascade
  )`)
  await addArrayIndexes(db, 'pricing_page_plans_benefits')

  await db.run(sql`CREATE TABLE IF NOT EXISTS pricing_page_enterprise_groups (
    _order integer NOT NULL,
    _parent_id integer NOT NULL,
    _locale text NOT NULL,
    id text PRIMARY KEY NOT NULL,
    title text,
    icon text DEFAULT 'users',
    FOREIGN KEY (_parent_id) REFERENCES pricing_page(id) ON UPDATE no action ON DELETE cascade
  )`)
  await addArrayIndexes(db, 'pricing_page_enterprise_groups')

  await db.run(sql`CREATE TABLE IF NOT EXISTS pricing_page_enterprise_groups_items (
    _order integer NOT NULL,
    _parent_id text NOT NULL,
    _locale text NOT NULL,
    id text PRIMARY KEY NOT NULL,
    text text,
    FOREIGN KEY (_parent_id) REFERENCES pricing_page_enterprise_groups(id) ON UPDATE no action ON DELETE cascade
  )`)
  await addArrayIndexes(db, 'pricing_page_enterprise_groups_items')

  await db.run(sql`CREATE TABLE IF NOT EXISTS pricing_page_faqs (
    _order integer NOT NULL,
    _parent_id integer NOT NULL,
    _locale text NOT NULL,
    id text PRIMARY KEY NOT NULL,
    question text,
    answer text,
    FOREIGN KEY (_parent_id) REFERENCES pricing_page(id) ON UPDATE no action ON DELETE cascade
  )`)
  await addArrayIndexes(db, 'pricing_page_faqs')

  await db.run(sql`CREATE TABLE IF NOT EXISTS pricing_page_blocks_rich_text_section (
    _order integer NOT NULL,
    _parent_id integer NOT NULL,
    _path text NOT NULL,
    _locale text NOT NULL,
    id text PRIMARY KEY NOT NULL,
    slot_key text,
    label text,
    title text,
    description text,
    header_alignment text,
    style text DEFAULT 'panel',
    block_name text,
    FOREIGN KEY (_parent_id) REFERENCES pricing_page(id) ON UPDATE no action ON DELETE cascade
  )`)
  await addArrayIndexes(db, 'pricing_page_blocks_rich_text_section', { path: true })

  await db.run(sql`CREATE TABLE IF NOT EXISTS pricing_page_blocks_rich_text_section_paragraphs (
    _order integer NOT NULL,
    _parent_id text NOT NULL,
    _locale text NOT NULL,
    id text PRIMARY KEY NOT NULL,
    text text,
    FOREIGN KEY (_parent_id) REFERENCES pricing_page_blocks_rich_text_section(id) ON UPDATE no action ON DELETE cascade
  )`)
  await addArrayIndexes(db, 'pricing_page_blocks_rich_text_section_paragraphs')

  await db.run(sql`CREATE TABLE IF NOT EXISTS pricing_page_blocks_rich_text_section_bullets (
    _order integer NOT NULL,
    _parent_id text NOT NULL,
    _locale text NOT NULL,
    id text PRIMARY KEY NOT NULL,
    text text,
    FOREIGN KEY (_parent_id) REFERENCES pricing_page_blocks_rich_text_section(id) ON UPDATE no action ON DELETE cascade
  )`)
  await addArrayIndexes(db, 'pricing_page_blocks_rich_text_section_bullets')

  await db.run(sql`CREATE TABLE IF NOT EXISTS pricing_page_blocks_cta_section (
    _order integer NOT NULL,
    _parent_id integer NOT NULL,
    _path text NOT NULL,
    _locale text NOT NULL,
    id text PRIMARY KEY NOT NULL,
    slot_key text,
    label text,
    title text,
    description text,
    header_alignment text,
    primary_cta_label text,
    primary_cta_href text,
    secondary_cta_label text,
    secondary_cta_href text,
    block_name text,
    FOREIGN KEY (_parent_id) REFERENCES pricing_page(id) ON UPDATE no action ON DELETE cascade
  )`)
  await addArrayIndexes(db, 'pricing_page_blocks_cta_section', { path: true })

  await db.run(sql`CREATE TABLE IF NOT EXISTS pricing_page_blocks_markdown_document (
    _order integer NOT NULL,
    _parent_id integer NOT NULL,
    _path text NOT NULL,
    _locale text NOT NULL,
    id text PRIMARY KEY NOT NULL,
    slot_key text,
    label text,
    title text,
    header_alignment text,
    markdown text,
    block_name text,
    FOREIGN KEY (_parent_id) REFERENCES pricing_page(id) ON UPDATE no action ON DELETE cascade
  )`)
  await addArrayIndexes(db, 'pricing_page_blocks_markdown_document', { path: true })

  await db.run(sql`CREATE TABLE IF NOT EXISTS pricing_page_blocks_image_section (
    _order integer NOT NULL,
    _parent_id integer NOT NULL,
    _path text NOT NULL,
    _locale text NOT NULL,
    id text PRIMARY KEY NOT NULL,
    slot_key text,
    label text,
    title text,
    header_alignment text,
    image_id integer,
    alt text,
    caption text,
    block_name text,
    FOREIGN KEY (image_id) REFERENCES media(id) ON UPDATE no action ON DELETE set null,
    FOREIGN KEY (_parent_id) REFERENCES pricing_page(id) ON UPDATE no action ON DELETE cascade
  )`)
  await addArrayIndexes(db, 'pricing_page_blocks_image_section', { path: true })

  await db.run(sql`CREATE TABLE IF NOT EXISTS _pricing_page_v (
    id integer PRIMARY KEY NOT NULL,
    version__status text DEFAULT 'draft',
    version_updated_at text,
    version_created_at text,
    created_at text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
    updated_at text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
    snapshot integer,
    published_locale text,
    latest integer,
    autosave integer,
    version_layout_accent text DEFAULT 'cobalt',
    version_layout_background text DEFAULT 'paper',
    version_layout_card_style text DEFAULT 'bordered',
    version_layout_card_radius text DEFAULT 'rounded',
    version_layout_density text DEFAULT 'comfortable',
    version_layout_plan_columns text DEFAULT 'auto'
  )`)
  for (const column of [
    'version__status',
    'created_at',
    'updated_at',
    'snapshot',
    'published_locale',
    'latest',
  ]) {
    await db.run(
      sql.raw(
        `CREATE INDEX IF NOT EXISTS _pricing_page_v_${column}_idx ON _pricing_page_v (${column})`,
      ),
    )
  }

  await db.run(sql`CREATE TABLE IF NOT EXISTS _pricing_page_v_locales (
    version_meta_title text,
    version_meta_description text,
    version_og_image_id integer,
    version_intro_eyebrow text,
    version_intro_title text,
    version_intro_description text,
    version_billing_show_toggle integer DEFAULT 1,
    version_billing_default_period text DEFAULT 'yearly',
    version_billing_monthly_label text,
    version_billing_yearly_label text,
    version_billing_discount_tag text,
    version_billing_monthly_announcement text,
    version_billing_yearly_announcement text,
    version_credit_pack_enabled integer DEFAULT 1,
    version_credit_pack_eyebrow text,
    version_credit_pack_title text,
    version_credit_pack_description text,
    version_credit_pack_credits numeric,
    version_credit_pack_price text,
    version_credit_pack_cta_label text,
    version_credit_pack_cta_href text,
    version_credit_pack_cta_style text DEFAULT 'default',
    version_credit_pack_cta_analytics_id text,
    version_credit_pack_cta_target_path text,
    version_enterprise_enabled integer DEFAULT 1,
    version_enterprise_eyebrow text,
    version_enterprise_title text,
    version_enterprise_description text,
    version_enterprise_contact_label text,
    version_enterprise_contact_href text,
    version_enterprise_contact_analytics_id text,
    version_faq_title text,
    id integer PRIMARY KEY NOT NULL,
    _locale text NOT NULL,
    _parent_id integer NOT NULL,
    FOREIGN KEY (version_og_image_id) REFERENCES media(id) ON UPDATE no action ON DELETE set null,
    FOREIGN KEY (_parent_id) REFERENCES _pricing_page_v(id) ON UPDATE no action ON DELETE cascade
  )`)
  await db.run(
    sql`CREATE INDEX IF NOT EXISTS _pricing_page_v_og_image_idx ON _pricing_page_v_locales (version_og_image_id, _locale)`,
  )
  await db.run(
    sql`CREATE UNIQUE INDEX IF NOT EXISTS _pricing_page_v_locales_locale_parent_id_unique ON _pricing_page_v_locales (_locale, _parent_id)`,
  )

  await db.run(sql`CREATE TABLE IF NOT EXISTS _pricing_page_v_version_plans (
    _order integer NOT NULL,
    _parent_id integer NOT NULL,
    _locale text NOT NULL,
    id integer PRIMARY KEY NOT NULL,
    plan_key text,
    name text,
    tone text DEFAULT 'standard',
    badge_label text,
    badge_icon text DEFAULT 'none',
    purpose text,
    pricing_mode text DEFAULT 'paid',
    free_label text,
    monthly_price text,
    yearly_price text,
    yearly_total text,
    yearly_saving text,
    unit text,
    free_note text,
    monthly_note text,
    benefits_title text,
    cta_label text,
    cta_href text,
    cta_style text DEFAULT 'default',
    cta_analytics_id text,
    cta_target_path text,
    _uuid text,
    FOREIGN KEY (_parent_id) REFERENCES _pricing_page_v(id) ON UPDATE no action ON DELETE cascade
  )`)
  await addArrayIndexes(db, '_pricing_page_v_version_plans')

  await db.run(sql`CREATE TABLE IF NOT EXISTS _pricing_page_v_version_plans_benefits (
    _order integer NOT NULL,
    _parent_id integer NOT NULL,
    _locale text NOT NULL,
    id integer PRIMARY KEY NOT NULL,
    lead text,
    text text,
    muted integer DEFAULT 0,
    _uuid text,
    FOREIGN KEY (_parent_id) REFERENCES _pricing_page_v_version_plans(id) ON UPDATE no action ON DELETE cascade
  )`)
  await addArrayIndexes(db, '_pricing_page_v_version_plans_benefits')

  await db.run(sql`CREATE TABLE IF NOT EXISTS _pricing_page_v_version_enterprise_groups (
    _order integer NOT NULL,
    _parent_id integer NOT NULL,
    _locale text NOT NULL,
    id integer PRIMARY KEY NOT NULL,
    title text,
    icon text DEFAULT 'users',
    _uuid text,
    FOREIGN KEY (_parent_id) REFERENCES _pricing_page_v(id) ON UPDATE no action ON DELETE cascade
  )`)
  await addArrayIndexes(db, '_pricing_page_v_version_enterprise_groups')

  await db.run(sql`CREATE TABLE IF NOT EXISTS _pricing_page_v_version_enterprise_groups_items (
    _order integer NOT NULL,
    _parent_id integer NOT NULL,
    _locale text NOT NULL,
    id integer PRIMARY KEY NOT NULL,
    text text,
    _uuid text,
    FOREIGN KEY (_parent_id) REFERENCES _pricing_page_v_version_enterprise_groups(id) ON UPDATE no action ON DELETE cascade
  )`)
  await addArrayIndexes(db, '_pricing_page_v_version_enterprise_groups_items')

  await db.run(sql`CREATE TABLE IF NOT EXISTS _pricing_page_v_version_faqs (
    _order integer NOT NULL,
    _parent_id integer NOT NULL,
    _locale text NOT NULL,
    id integer PRIMARY KEY NOT NULL,
    question text,
    answer text,
    _uuid text,
    FOREIGN KEY (_parent_id) REFERENCES _pricing_page_v(id) ON UPDATE no action ON DELETE cascade
  )`)
  await addArrayIndexes(db, '_pricing_page_v_version_faqs')

  await db.run(sql`CREATE TABLE IF NOT EXISTS _pricing_page_v_blocks_rich_text_section (
    _order integer NOT NULL,
    _parent_id integer NOT NULL,
    _path text NOT NULL,
    _locale text NOT NULL,
    id integer PRIMARY KEY NOT NULL,
    slot_key text,
    label text,
    title text,
    description text,
    header_alignment text,
    style text DEFAULT 'panel',
    _uuid text,
    block_name text,
    FOREIGN KEY (_parent_id) REFERENCES _pricing_page_v(id) ON UPDATE no action ON DELETE cascade
  )`)
  await addArrayIndexes(db, '_pricing_page_v_blocks_rich_text_section', { path: true })

  await db.run(sql`CREATE TABLE IF NOT EXISTS _pricing_page_v_blocks_rich_text_section_paragraphs (
    _order integer NOT NULL,
    _parent_id integer NOT NULL,
    _locale text NOT NULL,
    id integer PRIMARY KEY NOT NULL,
    text text,
    _uuid text,
    FOREIGN KEY (_parent_id) REFERENCES _pricing_page_v_blocks_rich_text_section(id) ON UPDATE no action ON DELETE cascade
  )`)
  await addArrayIndexes(db, '_pricing_page_v_blocks_rich_text_section_paragraphs')

  await db.run(sql`CREATE TABLE IF NOT EXISTS _pricing_page_v_blocks_rich_text_section_bullets (
    _order integer NOT NULL,
    _parent_id integer NOT NULL,
    _locale text NOT NULL,
    id integer PRIMARY KEY NOT NULL,
    text text,
    _uuid text,
    FOREIGN KEY (_parent_id) REFERENCES _pricing_page_v_blocks_rich_text_section(id) ON UPDATE no action ON DELETE cascade
  )`)
  await addArrayIndexes(db, '_pricing_page_v_blocks_rich_text_section_bullets')

  await db.run(sql`CREATE TABLE IF NOT EXISTS _pricing_page_v_blocks_cta_section (
    _order integer NOT NULL,
    _parent_id integer NOT NULL,
    _path text NOT NULL,
    _locale text NOT NULL,
    id integer PRIMARY KEY NOT NULL,
    slot_key text,
    label text,
    title text,
    description text,
    header_alignment text,
    primary_cta_label text,
    primary_cta_href text,
    secondary_cta_label text,
    secondary_cta_href text,
    _uuid text,
    block_name text,
    FOREIGN KEY (_parent_id) REFERENCES _pricing_page_v(id) ON UPDATE no action ON DELETE cascade
  )`)
  await addArrayIndexes(db, '_pricing_page_v_blocks_cta_section', { path: true })

  await db.run(sql`CREATE TABLE IF NOT EXISTS _pricing_page_v_blocks_markdown_document (
    _order integer NOT NULL,
    _parent_id integer NOT NULL,
    _path text NOT NULL,
    _locale text NOT NULL,
    id integer PRIMARY KEY NOT NULL,
    slot_key text,
    label text,
    title text,
    header_alignment text,
    markdown text,
    _uuid text,
    block_name text,
    FOREIGN KEY (_parent_id) REFERENCES _pricing_page_v(id) ON UPDATE no action ON DELETE cascade
  )`)
  await addArrayIndexes(db, '_pricing_page_v_blocks_markdown_document', { path: true })

  await db.run(sql`CREATE TABLE IF NOT EXISTS _pricing_page_v_blocks_image_section (
    _order integer NOT NULL,
    _parent_id integer NOT NULL,
    _path text NOT NULL,
    _locale text NOT NULL,
    id integer PRIMARY KEY NOT NULL,
    slot_key text,
    label text,
    title text,
    header_alignment text,
    image_id integer,
    alt text,
    caption text,
    _uuid text,
    block_name text,
    FOREIGN KEY (image_id) REFERENCES media(id) ON UPDATE no action ON DELETE set null,
    FOREIGN KEY (_parent_id) REFERENCES _pricing_page_v(id) ON UPDATE no action ON DELETE cascade
  )`)
  await addArrayIndexes(db, '_pricing_page_v_blocks_image_section', { path: true })
}

/**
 * 写入 Pricing 页面初始内容。
 * @param db 数据库连接
 */
async function seedPricingContent(db: MigrateUpArgs['db']): Promise<void> {
  await db.run(sql`INSERT OR IGNORE INTO pricing_page (
    id,
    _status,
    updated_at,
    created_at
  ) VALUES (
    ${PRICING_PAGE_ID},
    'published',
    strftime('%Y-%m-%dT%H:%M:%fZ', 'now'),
    strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
  )`)

  for (const [localeIndex, locale] of SITE_LOCALES.entries()) {
    await db.run(sql`INSERT OR IGNORE INTO pricing_page_locales (
      meta_title,
      meta_description,
      og_image_id,
      intro_eyebrow,
      intro_title,
      intro_description,
      billing_show_toggle,
      billing_default_period,
      billing_monthly_label,
      billing_yearly_label,
      billing_discount_tag,
      billing_monthly_announcement,
      billing_yearly_announcement,
      credit_pack_enabled,
      credit_pack_eyebrow,
      credit_pack_title,
      credit_pack_description,
      credit_pack_credits,
      credit_pack_price,
      credit_pack_cta_label,
      credit_pack_cta_href,
      credit_pack_cta_style,
      credit_pack_cta_analytics_id,
      credit_pack_cta_target_path,
      enterprise_enabled,
      enterprise_eyebrow,
      enterprise_title,
      enterprise_description,
      enterprise_contact_label,
      enterprise_contact_href,
      enterprise_contact_analytics_id,
      faq_title,
      id,
      _locale,
      _parent_id
    ) VALUES (
      ${'Noumi Pricing: Basic, Pro, Max & Enterprise Plans'},
      ${'Compare Noumi plans side by side — Basic, Pro, Max, and Enterprise, with monthly or yearly billing. See exactly what each tier includes before you start.'},
      NULL,
      ${'Plans & pricing'},
      ${'Choose your Noumi plan'},
      NULL,
      1,
      ${'yearly'},
      ${'Monthly'},
      ${'Yearly'},
      ${'Save 17%'},
      ${'Monthly billing selected'},
      ${'Yearly billing selected'},
      1,
      ${'Top-ups'},
      ${'Need more credits? Add a credit pack.'},
      ${'{credits} credits for {price}, charged once and never expiring. Credit packs add credits only: they work with the models in your current plan, and monthly credits are always used first.'},
      ${1000},
      ${'10.00'},
      ${'Buy credit pack'},
      NULL,
      ${'default'},
      ${'pricing_credit_pack_buy'},
      ${PRODUCT_TARGET},
      1,
      ${'Enterprise'},
      ${'Bring your team into one workspace.'},
      ${'Everything in Pro, with shared work, admin controls and dedicated support.'},
      ${'Contact sales'},
      ${'mailto:official@noumi.ai'},
      NULL,
      ${'Pricing FAQ'},
      ${960100 + localeIndex},
      ${locale},
      ${PRICING_PAGE_ID}
    )`)

    for (const [planIndex, plan] of PLAN_SEED.entries()) {
      const planId = `pricing-plan-${plan.key}-${locale}`
      await db.run(sql`INSERT OR IGNORE INTO pricing_page_plans (
        _order,
        _parent_id,
        _locale,
        id,
        plan_key,
        name,
        tone,
        badge_label,
        badge_icon,
        purpose,
        pricing_mode,
        free_label,
        monthly_price,
        yearly_price,
        yearly_total,
        yearly_saving,
        unit,
        free_note,
        monthly_note,
        benefits_title,
        cta_label,
        cta_href,
        cta_style,
        cta_analytics_id,
        cta_target_path
      ) VALUES (
        ${planIndex + 1},
        ${PRICING_PAGE_ID},
        ${locale},
        ${planId},
        ${plan.key},
        ${plan.name},
        ${plan.tone},
        ${plan.badgeLabel},
        ${plan.badgeIcon},
        ${plan.purpose},
        ${plan.pricingMode},
        ${plan.freeLabel},
        ${plan.monthlyPrice},
        ${plan.yearlyPrice},
        ${plan.yearlyTotal},
        ${plan.yearlySaving},
        ${plan.unit},
        ${plan.freeNote},
        ${plan.monthlyNote},
        ${plan.benefitsTitle},
        ${plan.ctaLabel},
        NULL,
        ${plan.ctaStyle},
        ${plan.ctaAnalyticsId},
        ${PRODUCT_TARGET}
      )`)

      for (const [benefitIndex, benefit] of plan.benefits.entries()) {
        await db.run(sql`INSERT OR IGNORE INTO pricing_page_plans_benefits (
          _order,
          _parent_id,
          _locale,
          id,
          lead,
          text,
          muted
        ) VALUES (
          ${benefitIndex + 1},
          ${planId},
          ${locale},
          ${`pricing-benefit-${plan.key}-${benefitIndex}-${locale}`},
          ${benefit.lead},
          ${benefit.text},
          ${benefit.muted ? 1 : 0}
        )`)
      }
    }

    for (const [groupIndex, group] of ENTERPRISE_GROUPS.entries()) {
      const groupId = `pricing-enterprise-${groupIndex}-${locale}`
      await db.run(sql`INSERT OR IGNORE INTO pricing_page_enterprise_groups (
        _order,
        _parent_id,
        _locale,
        id,
        title,
        icon
      ) VALUES (
        ${groupIndex + 1},
        ${PRICING_PAGE_ID},
        ${locale},
        ${groupId},
        ${group.title},
        ${group.icon}
      )`)

      for (const [itemIndex, item] of group.items.entries()) {
        await db.run(sql`INSERT OR IGNORE INTO pricing_page_enterprise_groups_items (
          _order,
          _parent_id,
          _locale,
          id,
          text
        ) VALUES (
          ${itemIndex + 1},
          ${groupId},
          ${locale},
          ${`pricing-enterprise-${groupIndex}-${itemIndex}-${locale}`},
          ${item}
        )`)
      }
    }

    for (const [faqIndex, faq] of FAQ_SEED.entries()) {
      await db.run(sql`INSERT OR IGNORE INTO pricing_page_faqs (
        _order,
        _parent_id,
        _locale,
        id,
        question,
        answer
      ) VALUES (
        ${faqIndex + 1},
        ${PRICING_PAGE_ID},
        ${locale},
        ${`pricing-faq-${faqIndex}-${locale}`},
        ${faq.question},
        ${faq.answer}
      )`)
    }
  }
}

/**
 * 新增 Pricing 页面全局配置。
 */
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await createPricingTables(db)
  await seedPricingContent(db)
}

/**
 * 回滚 Pricing 页面全局配置。
 */
export async function down({ db }: MigrateDownArgs): Promise<void> {
  for (const table of [
    '_pricing_page_v_blocks_image_section',
    '_pricing_page_v_blocks_markdown_document',
    '_pricing_page_v_blocks_cta_section',
    '_pricing_page_v_blocks_rich_text_section_bullets',
    '_pricing_page_v_blocks_rich_text_section_paragraphs',
    '_pricing_page_v_blocks_rich_text_section',
    '_pricing_page_v_version_faqs',
    '_pricing_page_v_version_enterprise_groups_items',
    '_pricing_page_v_version_enterprise_groups',
    '_pricing_page_v_version_plans_benefits',
    '_pricing_page_v_version_plans',
    '_pricing_page_v_locales',
    '_pricing_page_v',
    'pricing_page_blocks_image_section',
    'pricing_page_blocks_markdown_document',
    'pricing_page_blocks_cta_section',
    'pricing_page_blocks_rich_text_section_bullets',
    'pricing_page_blocks_rich_text_section_paragraphs',
    'pricing_page_blocks_rich_text_section',
    'pricing_page_faqs',
    'pricing_page_enterprise_groups_items',
    'pricing_page_enterprise_groups',
    'pricing_page_plans_benefits',
    'pricing_page_plans',
    'pricing_page_locales',
    'pricing_page',
  ]) {
    await db.run(sql.raw(`DROP TABLE IF EXISTS ${table}`))
  }
}
