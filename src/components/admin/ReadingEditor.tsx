'use client'
import { useField, useFormFields } from '@payloadcms/ui'
import { useMemo } from 'react'
import {
  defaults,
  headings,
  invalid,
  lines,
  settings,
  type Block,
  type Reading,
  type Choice,
} from '@/lib/site/reading-settings'
import './reading-editor.css'

const blockLabels = { summary: '要点列表', case: '案例说明', resource: '资源下载' }
const trialModes = { default: '官网默认', custom: '本文自定义', hide: '隐藏' }
function nextBlockId(blocks: Block[]) {
  const ids = new Set(blocks.map((block) => block.id))
  let index = blocks.length + 1
  while (ids.has('block-' + index)) index++
  return 'block-' + index
}

function Input({
  title,
  value,
  onChange,
  multi = false,
  hint = '',
}: {
  title: string
  value: string
  onChange: (s: string) => void
  multi?: boolean
  hint?: string
}) {
  return (
    <label>
      {title}
      {multi ? (
        <textarea
          rows={3}
          value={value}
          placeholder={hint}
          onChange={(e) => onChange(e.target.value)}
        />
      ) : (
        <input
          type="text"
          value={value}
          placeholder={hint}
          onChange={(e) => onChange(e.target.value)}
        />
      )}
    </label>
  )
}
function Pick({
  items,
  value,
  choose,
  title,
}: {
  items: Choice[]
  value: string
  choose: (c: Choice) => void
  title: string
}) {
  return (
    <label>
      {title}
      <select
        value={items.some((x) => x.url === value) ? value : ''}
        onChange={(e) => {
          const x = items.find((i) => i.url === e.target.value)
          if (x) choose(x)
        }}
      >
        <option value="">选择已有条目或填写下方链接</option>
        {items.map((x) => (
          <option key={x.url} value={x.url}>
            {x.title}
          </option>
        ))}
      </select>
    </label>
  )
}
export function ReadingEditor({
  path = 'readingLayout',
  cases = [],
  resources = [],
}: {
  path?: string
  cases?: Choice[]
  resources?: Choice[]
}) {
  const { value, setValue, showError, errorMessage } = useField<Reading>({ path })
  const md = useFormFields(([f]) => f.markdownContent?.value as string)
  const hs = useMemo(() => headings(md || ''), [md])
  const v = { ...defaults, ...value }
  const patch = (change: Partial<Reading>) => setValue({ ...v, ...change })
  const input = (key: keyof Reading, label: string, multi = false, hint = '') => (
    <Input
      title={label}
      value={String(v[key] || '')}
      onChange={(s) => patch({ [key]: s })}
      multi={multi}
      hint={hint}
    />
  )
  function position(val: string, onChange: (s: string) => void, block = false) {
    return (
      <label>
        {block ? '插入位置' : '跳转章节'}
        <select value={val} onChange={(e) => onChange(e.target.value)}>
          <option value="">{block ? '正文开头' : '选择正文标题'}</option>
          {val && !hs.includes(val) && val !== '@faq' && (
            <option value={val}>请重新选择 · {val}</option>
          )}
          {hs.map((h) => (
            <option key={h} value={h}>
              {block ? '章节末尾 · ' : ''}
              {h}
            </option>
          ))}
          {!block && <option value="@faq">FAQ</option>}
        </select>
      </label>
    )
  }
  const update = (i: number, change: Partial<Block>) =>
    patch({ blocks: v.blocks.map((b, j) => (j === i ? { ...b, ...change } : b)) })
  function move(i: number, step: number) {
    const blocks = v.blocks.slice()
    const [item] = blocks.splice(i, 1)
    blocks.splice(i + step, 0, item)
    patch({ blocks })
  }
  const add = (kind: Block['kind']) =>
    patch({
      blocks: [
        ...v.blocks,
        {
          kind,
          id: nextBlockId(v.blocks),
          title: kind === 'summary' ? 'Key takeaways' : '',
          after: '',
          body: '',
          label: kind === 'resource' ? 'Preview template' : 'View example',
          url: '',
          file: '',
          download: 'Download template',
        },
      ],
    })
  const result = settings.safeParse(v)
  const warning = result.success ? invalid(result.data, hs) : result.error.issues[0]?.message
  return (
    <section className="reading-fields">
      <header>
        <div>
          <strong>三栏阅读版</strong>
          <small>仅对本篇生效 · 保存草稿后可预览整页</small>
        </div>
        <label>
          <input
            type="checkbox"
            checked={v.enabled}
            onChange={(e) => patch({ enabled: e.target.checked })}
          />{' '}
          启用新版
        </label>
      </header>
      {v.enabled && (
        <>
          <details open>
            <summary>01　首屏与目录</summary>
            {input('intro', '详情页导语', true, '留空沿用摘要')}
            <div className="read-pair">
              {input('primary', '主按钮文字')}
              {position(v.target, (target) => patch({ target }))}
              {input('secondary', '次按钮文字')}
              {position(v.secondTarget, (secondTarget) => patch({ secondTarget }))}
            </div>
            <small>清空按钮文字可隐藏入口。章节取自正文二级标题，修改标题后请检查目标。</small>
            <details>
              <summary>目录短标题 · {hs.length} 个章节</summary>
              {hs.map((h) => (
                <Input
                  key={h}
                  title={h}
                  value={v.short[h] || ''}
                  hint={h}
                  onChange={(s) => patch({ short: { ...v.short, [h]: s } })}
                />
              ))}
            </details>
            <details>
              <summary>备用封面 · 优先使用媒体库封面</summary>
              {input('cover', '图片路径')}
              {input('alt', '图片说明')}
            </details>
          </details>
          <details>
            <summary>02　右栏试用卡 · {trialModes[v.trial]}</summary>
            <label>
              展示方式
              <select
                value={v.trial}
                onChange={(e) => patch({ trial: e.target.value as Reading['trial'] })}
              >
                {Object.entries(trialModes).map(([k, l]) => (
                  <option value={k} key={k}>
                    {l}
                  </option>
                ))}
              </select>
            </label>
            {v.trial === 'custom' && (
              <>
                {input('trialTitle', '标题')}
                {input('trialBody', '简介', true)}
                {input('benefits', '卖点 · 每行一条', true)}
                <div className="read-pair">
                  {input('trialLabel', '按钮文字')}
                  {input('trialUrl', '试用地址')}
                </div>
              </>
            )}
          </details>
          <details>
            <summary>03　右栏案例 · {v.caseUrl ? v.caseTitle : '未显示'}</summary>
            <Pick
              items={cases}
              title="选择案例 · 自动带入内容，可在本文单独改写"
              value={v.caseUrl}
              choose={(x) =>
                patch({
                  caseUrl: x.url,
                  caseTitle: x.title,
                  caseImage: x.image || '',
                  caseAlt: x.alt || x.title,
                  caseBody: x.description,
                  caseLabel: 'Worked example',
                  caseLink: 'View example',
                })
              }
            />
            <div className="read-pair">
              {input('caseLabel', '标签')}
              {input('caseTitle', '案例标题')}
            </div>
            {input('caseBody', '简介', true)}
            {input('caseImage', '图片路径')}
            {input('caseAlt', '图片说明')}
            {input('caseLink', '链接文字')}
            {input('caseUrl', '案例地址 · 清空隐藏')}
          </details>
          <details open>
            <summary>04　正文内容块 · {v.blocks.length}</summary>
            <small>选择正文开头或章节末尾。相同位置按以下顺序显示，原文引用保持原样。</small>
            {v.blocks.map((b, i) => {
              const change = (d: Partial<Block>) => update(i, d)
              const edit = (k: keyof Block, l: string, m = false) => (
                <Input
                  title={l}
                  value={String(b[k] || '')}
                  multi={m}
                  onChange={(s) => change({ [k]: s })}
                />
              )
              return (
                <details key={b.id}>
                  <summary>
                    {blockLabels[b.kind]}　{b.title || '新内容块'} {b.hidden ? '（隐藏）' : ''}
                  </summary>
                  {position(b.after, (after) => change({ after }), true)}
                  {b.kind !== 'summary' && (
                    <Pick
                      title={b.kind === 'case' ? '关联案例' : '关联资源'}
                      items={b.kind === 'case' ? cases : resources}
                      value={b.url}
                      choose={(c) =>
                        change({
                          url: c.url,
                          file: c.file || '',
                          title: b.title || c.title,
                          body: b.body || c.description,
                        })
                      }
                    />
                  )}
                  {edit('title', '标题')}
                  {edit('body', b.kind === 'summary' ? '要点 · 每行一条' : '说明文字', true)}
                  {b.kind !== 'summary' && (
                    <div className="read-pair">
                      {edit('label', '链接文字')}
                      {edit('url', '目标地址')}
                    </div>
                  )}
                  {b.kind === 'resource' && (
                    <div className="read-pair">
                      {edit('download', '下载文字')}
                      {edit('file', '文件路径 · 留空仅预览')}
                    </div>
                  )}
                  <aside>
                    <strong>{b.title}</strong>
                    {b.kind === 'summary' ? (
                      <ul>
                        {lines(b.body).map((s, j) => (
                          <li key={j}>{s}</li>
                        ))}
                      </ul>
                    ) : (
                      <p>{b.body}</p>
                    )}
                    {b.file && <b>{b.download} ↓　</b>}
                    {b.kind !== 'summary' && <b>{b.label} →</b>}
                  </aside>
                  <div className="read-row">
                    <button type="button" disabled={!i} onClick={() => move(i, -1)}>
                      上移
                    </button>
                    <button
                      type="button"
                      disabled={i === v.blocks.length - 1}
                      onClick={() => move(i, 1)}
                    >
                      下移
                    </button>
                    <button type="button" onClick={() => change({ hidden: !b.hidden })}>
                      {b.hidden ? '显示' : '隐藏'}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        patch({ blocks: [...v.blocks, { ...b, id: nextBlockId(v.blocks) }] })
                      }
                    >
                      复制
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (confirm('移除这个内容块？'))
                          patch({ blocks: v.blocks.filter((_, j) => i !== j) })
                      }}
                    >
                      删除
                    </button>
                  </div>
                </details>
              )
            })}
            <div className="read-row">
              {(Object.keys(blockLabels) as Block['kind'][]).map((k) => (
                <button key={k} type="button" onClick={() => add(k)}>
                  ＋ {blockLabels[k]}
                </button>
              ))}
            </div>
          </details>
          {warning && <p role="alert">{warning}</p>}
        </>
      )}
      {showError && <p role="alert">{errorMessage}</p>}
    </section>
  )
}
