import type { CollectionConfig } from 'payload'
import { adminOnlyAccess } from '@/access/cms'

export const LibrarySubscriptions: CollectionConfig = {
  slug: 'library-subscriptions',
  labels: {
    singular: { en: 'Free Library subscriber', zh: 'Free Library 订阅者' },
    plural: { en: 'Free Library subscriptions', zh: 'Free Library 订阅' },
  },
  admin: {
    group: 'Operations',
    useAsTitle: 'email',
    defaultColumns: ['email', 'resource', 'placement', 'status', 'createdAt'],
    description: '仅记录主动订阅的邮箱。发送前请筛选已订阅状态，排除退订用户。',
  },
  lockDocuments: false,
  access: {
    create: () => false,
    read: adminOnlyAccess,
    update: adminOnlyAccess,
    delete: adminOnlyAccess,
  },
  fields: [
    { name: 'email', type: 'email', required: true, unique: true, admin: { readOnly: true } },
    {
      name: 'resource',
      type: 'text',
      label: 'Resource',
      required: true,
      admin: { readOnly: true },
    },
    {
      name: 'placement',
      type: 'text',
      label: 'Download button',
      required: true,
      admin: { readOnly: true },
    },
    { name: 'consent', type: 'textarea', required: true, admin: { readOnly: true } },
    {
      name: 'status',
      type: 'select',
      defaultValue: 'subscribed',
      required: true,
      options: [
        { label: { en: 'Subscribed', zh: '已订阅' }, value: 'subscribed' },
        { label: { en: 'Unsubscribed', zh: '已退订' }, value: 'unsubscribed' },
      ],
    },
  ],
}
