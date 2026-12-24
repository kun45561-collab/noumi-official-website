import { parseUpdateExtras } from '@/lib/site/update-extras'
import { updateEditor } from './whats-new-editor'
import type { CollectionConfig, TextField } from 'payload'
import { contentCreateAccess, contentUpdateAccess } from '@/access/cms'
import {
  buildPreviewURL,
  contentDocumentReadAccess,
  getCollectionPreviewPath,
  PUBLIC_COLLECTION_VERSIONS,
} from '@/lib/site/publishing'
import { makeSlug, safeDestination, slugFormat } from '@/lib/site/update-fields'

function destination(name: string, label: string, required = false): TextField {
  return {
    name,
    label,
    type: 'text',
    required,
    validate: (v: string | null | undefined) =>
      (!v && !required) ||
      safeDestination(v) ||
      'Enter an HTTPS URL or a site path starting with /.',
  }
}
function demoOptions() {
  return [
    { label: 'RFP infographic', value: 'infographic' },
    { label: 'Google Workspace', value: 'connector' },
    { label: 'Project context & skills', value: 'workspace' },
  ]
}
const mediaTypes = [
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/gif',
  'image/avif',
  'video/mp4',
  'video/webm',
]
const forKinds =
  (...kinds: string[]) =>
  (_: unknown, row: { kind?: string }) =>
    kinds.includes(row?.kind || '')
export const WhatsNew: CollectionConfig = {
  slug: 'whats-new',
  typescript: { interface: 'ProductUpdate' },
  labels: { singular: 'Product update', plural: 'What’s New' },
  admin: {
    group: 'Content',
    useAsTitle: 'title',
    defaultColumns: ['title', 'releaseDate', 'updateType', '_status', 'updatedAt'],
    preview: (doc, { locale }) =>
      buildPreviewURL({ locale, path: getCollectionPreviewPath('whats-new', doc) }),
  },
  versions: PUBLIC_COLLECTION_VERSIONS,
  access: {
    read: contentDocumentReadAccess,
    create: contentCreateAccess,
    update: contentUpdateAccess,
    delete: contentCreateAccess,
  },
  hooks: {
    beforeValidate: [
      ({ data, originalDoc }) => {
        if (!data) return data
        if (!data.slug) data.slug = originalDoc?.slug || makeSlug(data.title || '')
        if (Array.isArray(data.sections)) {
          const ids = new Set(['overview'])
          for (const row of data.sections) {
            if (!row.anchor)
              row.anchor =
                originalDoc?.sections?.find((old: { id: string }) => row.id && row.id === old.id)
                  ?.anchor ||
                makeSlug(row.heading || row.toc || '') ||
                'section-' + (ids.size + 1)
            if (ids.has(row.anchor) && data._status === 'published')
              throw new Error('Each section needs a unique anchor.')
            ids.add(row.anchor)
          }
        }
        return data
      },
    ],
  },
  fields: [
    { name: 'title', type: 'text', required: true, label: 'Title' },
    {
      name: 'slug',
      type: 'text',
      unique: true,
      index: true,
      required: true,
      admin: {
        description: 'Generated from the first title when empty. Keep published URLs stable.',
      },
      validate: (v: string | null | undefined) =>
        (!!v && slugFormat.test(v)) || 'Use lowercase words separated by hyphens.',
    },
    {
      name: 'releaseDate',
      type: 'date',
      required: true,
      admin: {
        position: 'sidebar',
        date: { pickerAppearance: 'dayOnly' },
        description: 'Display date, not a publishing schedule.',
      },
    },
    {
      name: 'updateType',
      type: 'select',
      options: ['New', 'Improved'],
      required: true,
      defaultValue: 'New',
      admin: { position: 'sidebar' },
    },
    {
      type: 'tabs',
      tabs: [
        {
          label: 'Overview',
          fields: [
            { name: 'summary', type: 'textarea', label: 'List summary', required: true },
            { name: 'lead', type: 'textarea', label: 'Detail introduction', required: true },
            {
              name: 'previewKind',
              label: 'Feature preview',
              type: 'select',
              required: true,
              defaultValue: 'media',
              options: [{ label: 'Image, GIF or video', value: 'media' }, ...demoOptions()],
            },
            {
              name: 'cover',
              type: 'upload',
              relationTo: 'media',
              filterOptions: { mimeType: { in: mediaTypes } },
              required: true,
              admin: {
                condition: (_, s) => s?.previewKind === 'media',
                description: 'Use a wide image, GIF, MP4 or WebM. Set the description in Media.',
              },
            },
            {
              name: 'coverAlt',
              type: 'text',
              label: 'Cover alt text',
              admin: {
                condition: (_, s) => s?.previewKind === 'media',
                description: 'Optional override for the Media description.',
              },
            },
          ],
        },
        {
          label: 'Article content',
          fields: [
            {
              name: 'article',
              label: 'Article body · H2 adds a section to the table of contents',
              type: 'richText',
              editor: updateEditor,
              required: true,
              admin: {
                description:
                  'Paste a formatted article or Markdown. Heading 2 creates a directory entry. Type / on a new line to insert media, In practice, Note or an interactive demo.',
              },
            },
            {
              // Keep pre-migration anchors and abbreviated labels working for existing links.
              name: 'sections',
              type: 'array',
              admin: { hidden: true },
              fields: [
                {
                  name: 'kind',
                  type: 'select',
                  required: true,
                  defaultValue: 'section',
                  options: [
                    { label: 'Heading and paragraph', value: 'section' },
                    { label: 'Paragraph', value: 'paragraph' },
                    { label: 'In practice', value: 'scenario' },
                    { label: 'Steps', value: 'steps' },
                    { label: 'Note', value: 'note' },
                    { label: 'Image, GIF or video', value: 'media' },
                    { label: 'Interactive demo', value: 'demo' },
                    { label: 'Related link', value: 'link' },
                  ],
                },
                {
                  name: 'heading',
                  type: 'text',
                  label: 'Heading or link text',
                  admin: { condition: forKinds('section', 'scenario', 'steps', 'note', 'link') },
                  required: true,
                },
                {
                  name: 'body',
                  type: 'textarea',
                  admin: {
                    condition: forKinds('paragraph', 'section', 'scenario', 'note', 'steps'),
                    description: 'One line per paragraph or step. Use **bold** for emphasis.',
                  },
                  validate: (v, ctx) =>
                    (ctx.siblingData && (ctx.siblingData as { kind: string }).kind === 'section') ||
                    !!v?.trim() ||
                    'Add text to this block.',
                },
                {
                  name: 'asset',
                  type: 'upload',
                  relationTo: 'media',
                  filterOptions: { mimeType: { in: mediaTypes } },
                  required: true,
                  admin: { condition: forKinds('media') },
                },
                {
                  name: 'demo',
                  type: 'select',
                  options: [...demoOptions(), { label: 'Save as Doc', value: 'save' }],
                  admin: { condition: forKinds('demo') },
                  required: true,
                },
                {
                  ...destination('href', 'Related URL', true),
                  admin: { condition: forKinds('link') },
                },
                { name: 'toc', label: 'Short directory label', type: 'text' },
                {
                  name: 'anchor',
                  type: 'text',
                  admin: {
                    description: 'Generated once. Use a unique anchor other than overview.',
                  },
                  validate: (value: string | null | undefined, ctx: { data: unknown }) => {
                    const items = (ctx.data as { sections?: { anchor?: string }[] })?.sections
                    return (
                      !value ||
                      (value !== 'overview' &&
                        slugFormat.test(value) &&
                        (items?.filter((row) => row.anchor === value).length ?? 0) < 2) ||
                      'Enter a unique lowercase anchor with hyphens.'
                    )
                  },
                },
              ],
            },
          ],
        },
        {
          label: 'Sidebar & CTA',
          fields: [
            { name: 'cardTitle', type: 'text', required: true },
            { name: 'cardText', type: 'textarea', label: 'Card description', required: true },
            { name: 'benefitOne', type: 'text', label: 'Benefit 1', required: true },
            { name: 'benefitTwo', type: 'text', label: 'Benefit 2', required: true },
            { name: 'benefitThree', type: 'text', label: 'Benefit 3', required: true },
            { name: 'buttonText', type: 'text', required: true, defaultValue: 'Try Noumi Free' },
            destination('buttonUrl', 'Button URL', true),
            {
              name: 'cta',
              type: 'text',
              label: 'List CTA text',
              required: true,
              defaultValue: 'Try it in Noumi',
            },
            {
              ...destination('listUrl', 'List CTA URL'),
              admin: { description: 'Leave empty to reuse Button URL.' },
            },
          ],
        },
        {
          label: 'SEO & sharing',
          fields: [
            {
              name: 'metaTitle',
              type: 'text',
              admin: {
                description:
                  'Aim for 40–60 characters including Noumi. Defaults to title and brand.',
              },
            },
            {
              name: 'metaDescription',
              type: 'textarea',
              admin: { description: 'Aim for 120–160 characters. Defaults to list summary.' },
            },
            {
              name: 'ogTitle',
              label: 'OG title',
              type: 'text',
              admin: { description: 'Defaults to meta title.' },
            },
            {
              name: 'ogDescription',
              label: 'OG description',
              type: 'textarea',
              admin: { description: 'Defaults to meta description.' },
            },
            {
              name: 'ogImage',
              label: 'Share image',
              type: 'upload',
              relationTo: 'media',
              filterOptions: { mimeType: { like: 'image/' } },
              admin: { description: 'Defaults to cover image or site sharing artwork.' },
            },
            {
              name: 'schemaExtras',
              type: 'textarea',
              label: 'Structured Data (JSON-LD)',
              admin: { components: { Field: '/components/admin/WhatsNewSchema#WhatsNewSchema' } },
              validate: (raw) => parseUpdateExtras(raw).error || true,
            },
          ],
        },
      ],
    },
  ],
}
