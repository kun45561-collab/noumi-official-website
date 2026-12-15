import { ValidationError, type Access, type CollectionConfig } from 'payload'
import { contentCreateAccess, isCmsRequestUser } from '@/access/cms'
import { bannerPalette, isBannerColor, validBannerHref, validBannerPaths } from '@/lib/site/banner'
import { PUBLIC_COLLECTION_VERSIONS } from '@/lib/site/publishing'

const read: Access = ({ req }) => isCmsRequestUser(req.user)
const manage: Access = (args) => isCmsRequestUser(args.req.user) && contentCreateAccess(args)

export const Banners: CollectionConfig = {
  slug: 'banners',
  labels: { singular: 'Banner', plural: 'Banner 管理' },
  admin: {
    group: '网站管理',
    useAsTitle: 'title',
    defaultColumns: ['title', 'enabled', 'scope', 'priority', 'startsAt', 'endsAt', '_status'],
    components: { Description: '/components/admin/BannerEditor#BannerGuide' },
  },
  access: { read, readVersions: read, create: manage, update: manage, delete: manage },
  versions: {
    ...PUBLIC_COLLECTION_VERSIONS,
    drafts: { ...PUBLIC_COLLECTION_VERSIONS.drafts, schedulePublish: false, autosave: false },
  },
  hooks: {
    beforeChange: [
      ({ data, originalDoc }) => {
        const row = { ...originalDoc, ...data }
        if (row._status !== 'published') return data
        const errors: { path: string; message: string }[] = []
        if (!row.title?.trim()) errors.push({ path: 'title', message: '请填写内部活动名称' })
        if (!row.message?.trim()) errors.push({ path: 'message', message: '请填写公告文案' })
        if (
          Boolean(row.cta?.trim()) !== Boolean(row.href?.trim()) ||
          (row.href && !validBannerHref(row.href))
        )
          errors.push({
            path: 'href',
            message: '请同时填写链接文字和有效的站内路径或 HTTPS 地址，或同时留空。',
          })
        if (row.scope === 'paths' && !validBannerPaths(row.paths))
          errors.push({
            path: 'paths',
            message: '请填写站内路径，如 /pricing 或 /blog/*，每行一条。',
          })
        if (row.startsAt && row.endsAt && Date.parse(row.startsAt) >= Date.parse(row.endsAt))
          errors.push({ path: 'endsAt', message: '结束时间必须晚于开始时间。' })
        if (errors.length) throw new ValidationError({ errors })
        return data
      },
    ],
  },
  fields: [
    { name: 'title', type: 'text', label: '活动名称（仅后台）', required: true, maxLength: 80 },
    {
      name: 'preview',
      type: 'ui',
      admin: {
        disableListColumn: true,
        components: { Field: '/components/admin/BannerEditor#BannerPreview' },
      },
    },
    { name: 'message', type: 'text', label: '公告文案', required: true, maxLength: 120 },
    {
      name: 'mobileMessage',
      type: 'text',
      label: '手机短文案',
      maxLength: 60,
      admin: { description: '留空沿用公告文案。' },
    },
    {
      type: 'row',
      fields: [
        {
          name: 'cta',
          type: 'text',
          label: '链接文字',
          maxLength: 36,
          admin: { width: '35%', placeholder: 'Learn more' },
        },
        {
          name: 'href',
          type: 'text',
          label: '跳转地址',
          maxLength: 2048,
          admin: {
            width: '65%',
            placeholder: '/resources 或 https://…',
            description: '纯文字公告请将链接文字和地址都留空。',
          },
        },
      ],
    },
    {
      name: 'color',
      type: 'text',
      label: '背景色',
      required: true,
      defaultValue: bannerPalette[0],
      validate: (value: string | null | undefined) =>
        Boolean(value && isBannerColor(value)) || '请填写六位 HEX 色值，例如 #242033',
      admin: { components: { Field: '/components/admin/BannerEditor#BannerColor' } },
    },
    {
      name: 'dismissible',
      type: 'checkbox',
      label: '允许访客关闭（此浏览器不再显示该活动）',
      defaultValue: true,
    },
    {
      name: 'enabled',
      type: 'checkbox',
      label: '启用活动',
      defaultValue: false,
      hooks: { beforeDuplicate: [() => false] },
      admin: {
        position: 'sidebar',
        description: '开关更改需发布后生效，关闭后可随时再次启用。',
        components: { Cell: '/components/admin/BannerEditor#BannerState' },
      },
    },
    {
      name: 'scope',
      type: 'select',
      required: true,
      label: '展示范围',
      defaultValue: 'all',
      options: [
        { label: '全站', value: 'all' },
        { label: '仅首页', value: 'home' },
        { label: '指定页面', value: 'paths' },
      ],
      admin: { position: 'sidebar' },
    },
    {
      name: 'paths',
      type: 'textarea',
      label: '指定路径',
      admin: {
        position: 'sidebar',
        condition: (data) => data.scope === 'paths',
        description: '每行一个，如 /pricing。填写 /blog/* 可包含栏目及所有子页。',
      },
    },
    {
      name: 'priority',
      type: 'number',
      label: '优先级（数值越大越优先）',
      min: 0,
      max: 999,
      required: true,
      defaultValue: 10,
      admin: { position: 'sidebar' },
    },
    ...(['startsAt', 'endsAt'] as const).map((name) => ({
      name,
      type: 'date' as const,
      label: name === 'startsAt' ? '开始展示' : '结束展示',
      admin: {
        position: 'sidebar' as const,
        description:
          name === 'startsAt' ? '本地时间，留空发布后立即展示。' : '本地时间，留空长期有效。',
        date: {
          pickerAppearance: 'dayAndTime' as const,
          displayFormat: 'yyyy-MM-dd HH:mm',
          timeIntervals: 5,
        },
      },
    })),
  ],
}
