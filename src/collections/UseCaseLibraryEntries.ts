import type { CollectionConfig } from 'payload'

import {
  contentCreateAccess,
  contentUpdateAccess,
} from '@/access/cms'
import {
  buildPreviewURL,
  contentDocumentReadAccess,
  getCollectionPreviewPath,
  PUBLIC_COLLECTION_VERSIONS,
} from '@/lib/site/publishing'
import { USECASE_CATEGORIES, USECASE_FILTERS } from '@/lib/site/usecase-library-routes'
import { USECASE_EXAMPLES } from '@/lib/site/usecase-library-examples'

const entryIds = [
  ...USECASE_FILTERS.map(({ slug, label }) => ({ label, value: slug })),
  ...USECASE_EXAMPLES.map(({ name, slug }) => ({ label: name, value: slug })),
]

const categories = USECASE_CATEGORIES.map(({ slug, label }) => ({ label, value: slug }))
const caseFieldsOnly = (_data: unknown, siblings: { slug?: string }) =>
  USECASE_EXAMPLES.some(({ slug }) => slug === siblings.slug)

export const UseCaseLibraryEntries: CollectionConfig = {
  slug: 'use-case-library-entries',
  labels: { singular: 'Use Cases Library Entry', plural: 'Use Cases Library' },
  admin: {
    group: 'Content',
    useAsTitle: 'heading',
    defaultColumns: ['heading', 'slug', '_status', 'updatedAt'],
    preview: (doc, options) =>
      buildPreviewURL({
        locale: options.locale,
        path: getCollectionPreviewPath('use-case-library-entries', doc),
      }),
  },
  access: {
    read: contentDocumentReadAccess,
    create: contentCreateAccess,
    update: contentUpdateAccess,
    delete: contentCreateAccess,
  },
  versions: PUBLIC_COLLECTION_VERSIONS,
  fields: [
    { name: 'slug', type: 'select', options: entryIds, required: true, unique: true, index: true },
    { name: 'heading', type: 'text', required: true },
    { name: 'intro', type: 'textarea', required: true },
    {
      name: 'primaryCategory',
      type: 'select',
      options: categories,
      admin: { condition: caseFieldsOnly },
    },
    {
      name: 'secondaryCategory',
      type: 'select',
      options: categories,
      admin: { condition: caseFieldsOnly },
    },
    { name: 'displayOrder', type: 'number', min: 0, admin: { condition: caseFieldsOnly } },
    {
      name: 'editorialTags',
      type: 'text',
      admin: {
        condition: caseFieldsOnly,
        description: 'Up to three comma-separated reader-facing tags on the case card.',
      },
      validate: (value: string | null | undefined) =>
        !value ||
        value.split(',').filter((tag) => tag.trim()).length <= 3 ||
        'Enter up to three tags.',
    },
    { name: 'cardTitle', type: 'text', label: 'Card title (case pages)' },
    { name: 'summary', type: 'textarea', label: 'Card summary (case pages)' },
    {
      name: 'coverAlt',
      type: 'text',
      label: 'Cover image description (case pages)',
    },
    {
      name: 'body',
      type: 'textarea',
      required: true,
      label: 'Visible copy (Markdown)',
      admin: {
        description:
          'Start headings at H2. Use evidence from this example and link to real resources.',
      },
    },
    { name: 'title', type: 'text', required: true, label: 'SEO title', maxLength: 65 },
    {
      name: 'description',
      type: 'textarea',
      required: true,
      label: 'Meta description',
      maxLength: 165,
    },
    { name: 'shareTitle', type: 'text', required: true },
    { name: 'shareDescription', type: 'textarea', required: true },
  ],
}
