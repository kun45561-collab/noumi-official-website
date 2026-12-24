import type { Field, GlobalConfig } from 'payload'

import { contentUpdateAccess } from '@/access/cms'
import {
  createMarketingSectionsField,
  MARKETING_PAGE_SEO_FIELDS,
  RENDERED_MARKETING_SECTION_BLOCKS,
} from '@/fields/marketingContent'
import {
  buildPreviewURL,
  getGlobalPreviewPath,
  marketingGlobalReadAccess,
  PUBLIC_GLOBAL_VERSIONS,
} from '@/lib/site/publishing'

/** CTA 字段组；方案卡片与积分包共用。 */
const PRICING_CTA_FIELDS: Field[] = [
  { name: 'label', type: 'text', label: '按钮文案' },
  {
    name: 'href',
    type: 'text',
    label: '按钮链接',
    admin: { description: '留空时使用产品登录地址。' },
  },
  {
    name: 'style',
    type: 'select',
    label: '按钮样式',
    defaultValue: 'default',
    options: [
      { label: 'Default', value: 'default' },
      { label: 'Primary', value: 'primary' },
    ],
  },
  {
    name: 'analyticsId',
    type: 'text',
    label: '埋点 cta_id',
    admin: {
      description:
        '例如 pricing_pro_get_started；指向产品域的链接会自动补埋点，填写后可按按钮区分。',
    },
  },
  {
    name: 'targetPath',
    type: 'text',
    label: '埋点目标路径',
    admin: { description: '默认 /auth。' },
  },
]

/** Pricing 页面全局配置。 */
export const PricingPage: GlobalConfig = {
  slug: 'pricing-page',
  label: 'Pricing Page',
  versions: PUBLIC_GLOBAL_VERSIONS,
  access: {
    /** 前台读取公开内容，后台内容角色可读取草稿。 */
    read: marketingGlobalReadAccess,
    /** Pricing 属于营销内容，仅内容编辑与翻译角色可更新。 */
    update: contentUpdateAccess,
  },
  admin: {
    group: 'Pages',
    description:
      '整页内容、价格、FAQ、版式预设与附加分节都可直接通过 MCP / 后台修改并发布，发布即生效，无需部署。文案支持变量：{credits}、{price}、{plan.<套餐key>.total/monthly/yearly/saving/name}。',
    preview: (_doc, options) =>
      buildPreviewURL({
        locale: options.locale,
        path: getGlobalPreviewPath('pricing-page'),
      }),
  },
  fields: [
    ...MARKETING_PAGE_SEO_FIELDS,
    {
      name: 'intro',
      type: 'group',
      localized: true,
      label: '页面开头',
      fields: [
        { name: 'eyebrow', type: 'text', label: '角标' },
        { name: 'title', type: 'text', label: '主标题（H1）' },
        { name: 'description', type: 'textarea', label: '首屏说明' },
      ],
    },
    {
      name: 'billing',
      type: 'group',
      localized: true,
      label: '计费周期切换',
      fields: [
        {
          name: 'showToggle',
          type: 'checkbox',
          label: '显示月付 / 年付切换',
          defaultValue: true,
        },
        {
          name: 'defaultPeriod',
          type: 'select',
          label: '默认周期',
          defaultValue: 'yearly',
          options: [
            { label: 'Monthly', value: 'monthly' },
            { label: 'Yearly', value: 'yearly' },
          ],
        },
        { name: 'monthlyLabel', type: 'text', label: '月付按钮文案' },
        { name: 'yearlyLabel', type: 'text', label: '年付按钮文案' },
        { name: 'discountTag', type: 'text', label: '年付折扣标签' },
        { name: 'monthlyAnnouncement', type: 'text', label: '读屏播报（月付）' },
        { name: 'yearlyAnnouncement', type: 'text', label: '读屏播报（年付）' },
      ],
    },
    {
      name: 'layout',
      type: 'group',
      label: '样式与布局预设',
      admin: {
        description: '整页视觉只能从已审过的预设中选择（不写自定义 CSS），保证品牌一致性与对比度。',
      },
      fields: [
        {
          name: 'accent',
          type: 'select',
          label: '强调色',
          defaultValue: 'cobalt',
          options: [
            { label: 'Cobalt（当前蓝色）', value: 'cobalt' },
            { label: 'Brand（品牌靛蓝）', value: 'brand' },
          ],
        },
        {
          name: 'background',
          type: 'select',
          label: '页面底色',
          defaultValue: 'paper',
          options: [
            { label: 'Paper（当前）', value: 'paper' },
            { label: 'Cream', value: 'cream' },
            { label: 'White', value: 'white' },
          ],
        },
        {
          name: 'cardStyle',
          type: 'select',
          label: '卡片样式',
          defaultValue: 'bordered',
          options: [
            { label: 'Bordered（当前）', value: 'bordered' },
            { label: 'Elevated', value: 'elevated' },
            { label: 'Flat', value: 'flat' },
          ],
        },
        {
          name: 'cardRadius',
          type: 'select',
          label: '卡片圆角',
          defaultValue: 'rounded',
          options: [
            { label: 'Rounded 18px（当前）', value: 'rounded' },
            { label: 'Soft 12px', value: 'soft' },
            { label: 'Sharp 6px', value: 'sharp' },
          ],
        },
        {
          name: 'density',
          type: 'select',
          label: '内容密度',
          defaultValue: 'comfortable',
          options: [
            { label: 'Comfortable（当前）', value: 'comfortable' },
            { label: 'Compact', value: 'compact' },
          ],
        },
        {
          name: 'planColumns',
          type: 'select',
          label: '套餐列数（桌面端）',
          defaultValue: 'auto',
          options: [
            { label: 'Auto（按套餐数，最多 3 列）', value: 'auto' },
            { label: '2 列', value: 'two' },
            { label: '3 列', value: 'three' },
          ],
        },
      ],
    },
    {
      name: 'plans',
      type: 'array',
      localized: true,
      label: '套餐卡片',
      labels: { singular: 'Plan', plural: 'Plans' },
      admin: { description: '套餐顺序即展示顺序；删除全部套餐时前台回退到内置默认页。' },
      fields: [
        {
          name: 'planKey',
          type: 'text',
          label: '标识 key',
          required: true,
          admin: {
            description: '英文小写，用于 {plan.<key>.*} 变量，例如 pro、max、payg。',
          },
        },
        { name: 'name', type: 'text', label: '套餐名称', required: true },
        {
          name: 'tone',
          type: 'select',
          label: '视觉样式',
          defaultValue: 'standard',
          options: [
            { label: 'Standard', value: 'standard' },
            { label: 'Featured（强调边框）', value: 'featured' },
          ],
        },
        { name: 'badgeLabel', type: 'text', label: '徽标文案' },
        {
          name: 'badgeIcon',
          type: 'select',
          label: '徽标图标',
          defaultValue: 'none',
          options: [
            { label: '无', value: 'none' },
            { label: 'Flame', value: 'flame' },
            { label: 'Star', value: 'star' },
            { label: 'Bolt', value: 'bolt' },
          ],
        },
        { name: 'purpose', type: 'textarea', label: '一句话说明' },
        {
          name: 'pricingMode',
          type: 'select',
          label: '计费类型',
          defaultValue: 'paid',
          options: [
            { label: 'Paid（月付 / 年付）', value: 'paid' },
            { label: 'Free', value: 'free' },
          ],
        },
        {
          name: 'freeLabel',
          type: 'text',
          label: '免费金额文案',
          admin: { condition: (_, siblingData) => siblingData?.pricingMode === 'free' },
        },
        {
          name: 'monthlyPrice',
          type: 'text',
          label: '月付价格（不含 $）',
          admin: { condition: (_, siblingData) => siblingData?.pricingMode !== 'free' },
        },
        {
          name: 'yearlyPrice',
          type: 'text',
          label: '年付折后月价（不含 $）',
          admin: { condition: (_, siblingData) => siblingData?.pricingMode !== 'free' },
        },
        {
          name: 'yearlyTotal',
          type: 'text',
          label: '年付总价（不含 $）',
          admin: { condition: (_, siblingData) => siblingData?.pricingMode !== 'free' },
        },
        {
          name: 'yearlySaving',
          type: 'text',
          label: '年付节省金额（不含 $）',
          admin: { condition: (_, siblingData) => siblingData?.pricingMode !== 'free' },
        },
        { name: 'unit', type: 'text', label: '价格单位', admin: { description: '例如 / month' } },
        {
          name: 'freeNote',
          type: 'text',
          label: '免费套餐计费说明',
          admin: { condition: (_, siblingData) => siblingData?.pricingMode === 'free' },
        },
        {
          name: 'monthlyNote',
          type: 'text',
          label: '月付计费说明',
          admin: { condition: (_, siblingData) => siblingData?.pricingMode !== 'free' },
        },
        { name: 'benefitsTitle', type: 'text', label: '权益标题' },
        {
          name: 'benefits',
          type: 'array',
          label: '权益列表',
          fields: [
            { name: 'lead', type: 'text', label: '高亮前缀（如 2,000）' },
            { name: 'text', type: 'textarea', label: '说明' },
            { name: 'muted', type: 'checkbox', label: '弱化显示（未包含项）', defaultValue: false },
          ],
        },
        {
          name: 'cta',
          type: 'group',
          label: '行动按钮',
          fields: PRICING_CTA_FIELDS,
        },
      ],
    },
    {
      name: 'creditPack',
      type: 'group',
      localized: true,
      label: '积分包区块',
      fields: [
        { name: 'enabled', type: 'checkbox', label: '显示区块', defaultValue: true },
        { name: 'eyebrow', type: 'text', label: '角标' },
        { name: 'title', type: 'text', label: '标题' },
        {
          name: 'description',
          type: 'textarea',
          label: '说明',
          admin: { description: '支持 {credits} 与 {price} 变量。' },
        },
        { name: 'credits', type: 'number', label: '积分数量（{credits}）' },
        { name: 'price', type: 'text', label: '价格（{price}，不含 $）' },
        { name: 'cta', type: 'group', label: '行动按钮', fields: PRICING_CTA_FIELDS },
      ],
    },
    {
      name: 'enterprise',
      type: 'group',
      localized: true,
      label: '企业版区块',
      fields: [
        { name: 'enabled', type: 'checkbox', label: '显示区块', defaultValue: true },
        { name: 'eyebrow', type: 'text', label: '角标' },
        { name: 'title', type: 'text', label: '标题' },
        { name: 'description', type: 'textarea', label: '说明' },
        { name: 'contactLabel', type: 'text', label: '联系按钮文案' },
        { name: 'contactHref', type: 'text', label: '联系按钮链接' },
        { name: 'contactAnalyticsId', type: 'text', label: '联系按钮埋点 cta_id' },
        {
          name: 'groups',
          type: 'array',
          label: '能力分组',
          fields: [
            { name: 'title', type: 'text', label: '分组标题' },
            {
              name: 'icon',
              type: 'select',
              label: '图标',
              defaultValue: 'users',
              options: [
                { label: 'Users', value: 'users' },
                { label: 'Grid', value: 'grid' },
                { label: 'Shield', value: 'shield' },
              ],
            },
            {
              name: 'items',
              type: 'array',
              label: '条目',
              fields: [{ name: 'text', type: 'textarea', label: '内容' }],
            },
          ],
        },
      ],
    },
    {
      name: 'faqTitle',
      type: 'text',
      localized: true,
      label: 'FAQ 标题',
    },
    {
      name: 'faqs',
      type: 'array',
      localized: true,
      label: 'FAQ 条目',
      admin: { description: '回答支持 {plan.<key>.*}、{credits}、{price} 变量。' },
      fields: [
        { name: 'question', type: 'text', label: '问题' },
        { name: 'answer', type: 'textarea', label: '回答' },
      ],
    },
    createMarketingSectionsField({
      blocks: RENDERED_MARKETING_SECTION_BLOCKS,
      description:
        '页面额外内容分节，可自由增删排序。slotKey 决定插入位置：after-plans（套餐卡片之后）、after-enterprise（企业版之后）、留空或 after-faq（FAQ 之后）。',
    }),
  ],
}
