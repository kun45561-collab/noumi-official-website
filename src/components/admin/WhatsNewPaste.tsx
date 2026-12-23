'use client'
import { useEffect } from 'react'
import { createClientFeature } from '@payloadcms/richtext-lexical/client'
import { useLexicalComposerContext } from '@payloadcms/richtext-lexical/lexical/react/LexicalComposerContext'
import { $generateNodesFromDOM } from '@payloadcms/richtext-lexical/lexical/html'
import {
  PASTE_COMMAND,
  COMMAND_PRIORITY_HIGH,
  $insertNodes,
} from '@payloadcms/richtext-lexical/lexical'
import DOMPurify from 'dompurify'
import { marked } from 'marked'

// Keep rich clipboard content and media on the native paste path. Convert an
// entire Markdown draft in one undoable edit at the current selection.
function MarkdownPaste(): null {
  const [editor] = useLexicalComposerContext()
  useEffect(
    () =>
      editor.registerCommand(
        PASTE_COMMAND,
        (event) => {
          if (!('clipboardData' in event) || !event.clipboardData) return false
          const data = event.clipboardData
          const text = data.getData('text/plain')
          if (
            data.files.length ||
            data.getData('application/x-lexical-editor') ||
            !text.includes('\n') ||
            !/^(?:#{1,3} |[-*] |\d+\. )/m.test(text) ||
            /<(?:h[1-6]|ol|ul|table|img)\b/i.test(data.getData('text/html'))
          )
            return false
          const html = DOMPurify.sanitize(marked.parse(text, { async: false }), {
            ALLOWED_TAGS: [
              'p',
              'strong',
              'em',
              'u',
              'a',
              'ol',
              'ul',
              'li',
              'blockquote',
              'br',
              'code',
              'h1',
              'h2',
              'h3',
              'h4',
              'h5',
              'h6',
            ],
            ALLOWED_ATTR: ['href'],
          })
          const doc = new DOMParser().parseFromString(html, 'text/html')
          for (const title of doc.querySelectorAll('h1,h4,h5,h6')) {
            const heading = doc.createElement(title.tagName === 'H1' ? 'h2' : 'h3')
            while (title.firstChild) heading.appendChild(title.firstChild)
            title.replaceWith(heading)
          }
          const nodes = $generateNodesFromDOM(editor, doc)
          if (!nodes.length) return false
          event.preventDefault()
          $insertNodes(nodes)
          return true
        },
        COMMAND_PRIORITY_HIGH,
      ),
    [editor],
  )
  return null
}
export const WhatsNewPaste = createClientFeature({
  plugins: [{ Component: MarkdownPaste, position: 'normal' }],
})
