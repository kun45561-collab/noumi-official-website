import {
  lexicalEditor,
  HeadingFeature,
  ParagraphFeature,
  BoldFeature,
  ItalicFeature,
  UnderlineFeature,
  InlineCodeFeature,
  OrderedListFeature,
  UnorderedListFeature,
  LinkFeature,
  BlockquoteFeature,
  FixedToolbarFeature,
  InlineToolbarFeature,
  UploadFeature,
  BlocksFeature,
  createServerFeature,
} from '@payloadcms/richtext-lexical'
import type { Block } from 'payload'

function callout(slug: string, name: string): Block {
  return {
    slug,
    admin: { disableBlockName: true },
    labels: { singular: name, plural: name },
    fields: [
      { type: 'text', name: 'heading', label: 'Title', required: true, defaultValue: name },
      {
        type: 'textarea',
        name: 'body',
        label: 'Text',
        required: true,
        admin: { description: 'One paragraph per line. Use **bold** for emphasis.' },
      },
    ],
  }
}
const paste = createServerFeature({
  key: 'whatsNewPaste',
  feature: { ClientFeature: '/components/admin/WhatsNewPaste#WhatsNewPaste' },
})

export const updateEditor = lexicalEditor({
  features: [
    ParagraphFeature(),
    HeadingFeature({ enabledHeadingSizes: ['h2', 'h3'] }),
    BoldFeature(),
    ItalicFeature(),
    UnderlineFeature(),
    InlineCodeFeature(),
    BlockquoteFeature(),
    OrderedListFeature(),
    UnorderedListFeature(),
    LinkFeature({ enabledCollections: [] }),
    UploadFeature({ enabledCollections: ['media'] }),
    BlocksFeature({
      blocks: [
        callout('updateExample', 'In practice'),
        callout('updateNote', 'Note'),
        {
          slug: 'updateDemo',
          admin: { disableBlockName: true },
          labels: { singular: 'Interactive demo', plural: 'Interactive demos' },
          fields: [
            {
              type: 'select',
              name: 'demo',
              required: true,
              options: [
                { label: 'RFP infographic', value: 'infographic' },
                { label: 'Google Workspace', value: 'connector' },
                { label: 'Project context & skills', value: 'workspace' },
                { label: 'Save as Doc', value: 'save' },
              ],
            },
          ],
        },
      ],
    }),
    FixedToolbarFeature(),
    InlineToolbarFeature(),
    paste(),
  ],
})
