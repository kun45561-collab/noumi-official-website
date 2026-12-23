'use client'
import { useDocumentInfo, useField, useFormFields } from '@payloadcms/ui'
import type { TextareaFieldClientComponent } from 'payload'
import { useEffect, useRef, useState } from 'react'
import type { Media, ProductUpdate } from '@/payload-types'
import { makeSlug } from '@/lib/site/update-fields'
import { parseUpdateExtras } from '@/lib/site/update-extras'
import {
  productionURL,
  updateOrigin,
  updateGraph,
  serializeUpdateGraph,
} from '@/lib/site/update-graph'
import './whats-new-schema.css'

function useImage(value: unknown) {
  const id = typeof value === 'number' || typeof value === 'string' ? value : null
  const [asset, setAsset] = useState<Media>()
  const [failedId, setFailedId] = useState<number | string | null>(null)
  const failed = !!id && id === failedId
  useEffect(() => {
    if (!id) return
    const controller = new AbortController()
    fetch('/api/media/' + encodeURIComponent(id) + '?depth=0', { signal: controller.signal })
      .then((r) => {
        if (!r.ok) throw Error()
        return r.json() as Promise<Media>
      })
      .then((data: Media) => {
        if (!controller.signal.aborted) {
          setAsset(data)
          setFailedId(null)
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) setFailedId(id)
      })
    return () => controller.abort()
  }, [id])
  const image =
    value && typeof value === 'object'
      ? (value as Media)
      : id && String(asset?.id) === String(id)
        ? asset
        : undefined
  return { image, loading: !!id && !image && !failed, failed }
}

const samples = {
  FAQPage: {
    '@type': 'FAQPage',
    mainEntity: [
      { '@type': 'Question', name: '', acceptedAnswer: { '@type': 'Answer', text: '' } },
    ],
  },
  VideoObject: {
    '@type': 'VideoObject',
    name: '',
    description: '',
    thumbnailUrl: '',
    uploadDate: '',
    contentUrl: '',
  },
}
export const WhatsNewSchema: TextareaFieldClientComponent = ({ path, readOnly }) => {
  const { value, setValue, showError, errorMessage } = useField<string>({ path })
  const { initialData } = useDocumentInfo()
  const fields = useFormFields(([f]) => f)
  const read = (key: string) => (fields[key] ? fields[key].value : initialData?.[key])
  const str = (key: string) => String(read(key) ?? '')
  const raw = value || ''
  const [simulate, setSimulate] = useState(false)
  const [copied, setCopied] = useState('')
  const preview = useRef<HTMLTextAreaElement>(null)
  const extra = parseUpdateExtras(raw)
  const title = str('title')
  const slug = str('slug') || makeSlug(title)
  const previewKind = str('previewKind') as ProductUpdate['previewKind']
  const og = useImage(read('ogImage'))
  const cover = useImage(previewKind === 'media' && !read('ogImage') ? read('cover') : undefined)
  const origin = simulate ? productionURL : updateOrigin
  const result = updateGraph(
    {
      title,
      slug,
      lead: str('lead'),
      updatedAt: str('updatedAt') || undefined,
      releaseDate: str('releaseDate'),
      ogImage: og.image,
      previewKind,
      cover: cover.image,
      schemaExtras: raw,
    },
    [],
    origin,
  )
  const code = serializeUpdateGraph(result, 2)
  const warning =
    extra.error ||
    (og.failed || cover.failed
      ? '无法读取图片，请检查媒体库。'
      : og.loading || cover.loading
        ? '正在读取图片…'
        : !title || !slug || !str('lead') || !str('releaseDate')
          ? '请填写标题、网址、详情简介和发布日期，再复制完整数据。'
          : '')

  useEffect(() => {
    if (!copied) return
    const t = setTimeout(() => setCopied(''), 3200)
    return () => clearTimeout(t)
  }, [copied, code])
  async function copy() {
    try {
      if (!navigator.clipboard?.writeText) throw Error()
      await navigator.clipboard.writeText(code)
      setCopied('已复制')
    } catch {
      preview.current?.focus()
      preview.current?.select()
      try {
        if (document.execCommand('copy')) {
          setCopied('已复制')
          return
        }
      } catch {}
      setCopied('已选中，请按 ⌘C 或 Ctrl+C')
    }
  }
  return (
    <section className="wn-schema" aria-label="Structured Data (JSON-LD)">
      <div className="wns-row">
        <h3>Structured Data (JSON-LD)</h3>
        <span className="wns-auto">自动生成</span>
      </div>
      <p>标题、详情简介、日期与分享图片会自动同步。常规更新无需填写。</p>
      <div className="wns-tags">
        {result['@graph'].map((n, i) => (
          <span key={i}>{String(n['@type'])}</span>
        ))}
      </div>
      <div className="wns-box">
        <div className="wns-row">
          <label htmlFor="wn-graph">完整预览</label>
          {updateOrigin !== productionURL && (
            <select
              aria-label="预览域名"
              value={simulate ? 'live' : 'current'}
              onChange={(e) => setSimulate(e.target.value === 'live')}
            >
              <option value="current">当前环境</option>
              <option value="live">正式域名模拟</option>
            </select>
          )}
          <button type="button" className="wns-copy" disabled={!!warning} onClick={copy}>
            <svg
              width="15"
              height="15"
              viewBox="0 0 16 16"
              fill="none"
              stroke="currentColor"
              aria-hidden="true"
            >
              <rect x="5" y="5" width="9" height="9" rx="1.5" />
              <path d="M10.5 4V2H2v8.5h2" />
            </svg>
            {copied || '复制 JSON-LD'}
          </button>
        </div>
        <textarea ref={preview} id="wn-graph" readOnly spellCheck={false} value={code} rows={12} />
        <div className="wns-foot">
          {origin} · {simulate ? '仅模拟网址，不会发布' : '修改时间以保存结果为准'}
        </div>
      </div>
      {warning && (
        <p className="wns-warning" role="alert">
          {warning}
          {extra.error ? ' 当前仅预览自动生成部分。' : ''}
        </p>
      )}
      <details open={Boolean(raw.trim() || showError)}>
        <summary>补充结构化数据（可选）</summary>
        <p>
          只添加本页读者能看到的内容。可粘贴 JSON 对象、数组或 @graph，勿重复填写上方的自动类型。
        </p>
        {!readOnly && !raw.trim() && (
          <div className="wns-row">
            {Object.entries(samples).map(([k, v]) => (
              <button key={k} type="button" onClick={() => setValue(JSON.stringify(v, null, 2))}>
                ＋ {k} 模板
              </button>
            ))}
          </div>
        )}
        <textarea
          aria-label="补充 JSON-LD"
          placeholder="留空即可使用自动生成的数据"
          rows={9}
          readOnly={readOnly}
          value={raw}
          spellCheck={false}
          onChange={(e) => setValue(e.target.value)}
          aria-invalid={!!extra.error}
        />
        {extra.error ? (
          <div role="alert" className="wns-warning">
            {extra.error}
          </div>
        ) : showError && errorMessage ? (
          <div className="wns-warning">{errorMessage}</div>
        ) : extra.nodes.length > 0 ? (
          <div role="status">已合并 {extra.nodes.length} 项补充数据。请核对内容与页面一致。</div>
        ) : null}
      </details>
    </section>
  )
}
