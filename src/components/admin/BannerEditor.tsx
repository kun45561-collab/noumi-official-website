'use client'

import { useDocumentInfo, useField, useFormFields } from '@payloadcms/ui'
import { usePathname } from 'next/navigation'
import type { DefaultCellComponentProps, TextFieldClientComponent } from 'payload'
import { useEffect, useRef, useState } from 'react'
import { bannerPalette, bannerStatus, bannerStyle, validBannerHref } from '@/lib/site/banner'
import './BannerEditor.css'

export function BannerState({ rowData }: DefaultCellComponentProps) {
  const [now, setNow] = useState(Date.now)
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 30000)
    return () => clearInterval(timer)
  }, [])
  const status = bannerStatus(rowData, now)
  return (
    <span className="campaign-state" data-live={status === '展示中'}>
      {status}
    </span>
  )
}

export const BannerColor: TextFieldClientComponent = ({ path, readOnly }) => {
  const { value, setValue, showError, errorMessage } = useField<string>({ path })
  const { backgroundColor, contrast, color } = bannerStyle(value)
  return (
    <fieldset className="campaign-palette" disabled={readOnly}>
      <legend>背景色</legend>
      <div>
        {bannerPalette.map((hex) => (
          <button
            key={hex}
            type="button"
            aria-label={hex}
            aria-pressed={value === hex}
            style={{ backgroundColor: hex }}
            onClick={() => setValue(hex)}
          />
        ))}
        <input
          aria-label="自定义背景色"
          type="color"
          value={backgroundColor}
          onChange={(e) => setValue(e.target.value)}
        />
        <input
          aria-label="HEX 色值"
          type="text"
          value={value || ''}
          maxLength={7}
          onChange={(e) => setValue(e.target.value)}
        />
      </div>
      <small>
        {showError
          ? errorMessage
          : '自动匹配' +
            (color === '#fff' ? '白色' : '黑色') +
            '文字 · 对比度 ' +
            contrast.toFixed(2) +
            ':1'}
      </small>
    </fieldset>
  )
}

function BannerMetrics() {
  const { id } = useDocumentInfo()
  const [counts, setCounts] = useState<{ views: number; clicks: number } | null>(null)
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    if (!id) return
    const controller = new AbortController()
    fetch('/api/site/banners/metrics?id=' + id, { cache: 'no-store', signal: controller.signal })
      .then(async (r) => {
        if (!r.ok) throw Error()
        return r.json() as Promise<{ views: number; clicks: number }>
      })
      .then((data) => {
        if (!controller.signal.aborted) setCounts(data)
      })
      .catch(() => {
        if (!controller.signal.aborted) setFailed(true)
      })
    return () => controller.abort()
  }, [id])
  if (!id) return null
  if (failed) return <p>暂时无法读取活动数据。</p>
  if (!counts) return null
  return (
    <footer className="campaign-counts">
      <div>
        曝光 <b>{counts.views.toLocaleString()}</b>　点击 <b>{counts.clicks.toLocaleString()}</b>
        　点击率{' '}
        <b>{counts.views ? ((100 * counts.clicks) / counts.views).toFixed(2) + '%' : '—'}</b>
      </div>
      <small>仅统计同意分析的访客，按展示次数计算。测试环境不采集。</small>
    </footer>
  )
}

export function BannerPreview() {
  const [mobile, setMobile] = useState(false)
  const copy = useFormFields(([f]) => f.message?.value as string)
  const short = useFormFields(([f]) => f.mobileMessage?.value as string)
  const cta = useFormFields(([f]) => f.cta?.value as string)
  const href = useFormFields(([f]) => f.href?.value as string)
  const close = useFormFields(([f]) => f.dismissible?.value)
  const bg = useFormFields(([f]) => f.color?.value as string)
  const { color, backgroundColor } = bannerStyle(bg)
  const valid = href && validBannerHref(href)
  return (
    <div className="campaign-preview">
      <div>
        <strong>效果预览</strong>
        <span>
          {['桌面', '手机'].map((label, i) => (
            <button
              key={label}
              type="button"
              aria-pressed={mobile === Boolean(i)}
              onClick={() => setMobile(Boolean(i))}
            >
              {label}
            </button>
          ))}
        </span>
      </div>
      <section style={{ maxWidth: mobile ? 390 : undefined }}>
        <div style={{ backgroundColor, color, fontSize: mobile ? 13 : 14 }}>
          {(mobile && short?.trim()) || copy || '在下方填写公告文案'}
          {cta && <u>{cta} →</u>}
          {Boolean(close) && <span aria-hidden="true">×</span>}
        </div>
        <nav>
          <b>Noumi.ai</b>
          <span>Try Noumi Free</span>
        </nav>
      </section>
      <small>
        {valid ? (
          <a href={href} target="_blank" rel="noreferrer">
            检查链接 ↗ {href}
          </a>
        ) : href || cta ? (
          '请填写有效的站内路径或 HTTPS 地址'
        ) : (
          '纯文字公告，可在下方添加链接'
        )}
      </small>
      <BannerMetrics />
    </div>
  )
}

function GuideContent() {
  return (
    <ol className="campaign-guide__steps">
      <li>
        <strong>新建活动，预览文案</strong>
        <p>
          Banner 显示在官网导航栏上方，适合推广活动、产品更新和免费资源。点击「新建」（Create
          New），填写内部活动名称和访客看到的公告文案。
        </p>
        <p>
          选择背景色，系统会自动搭配黑字或白字。切换「桌面」和「手机」检查换行。手机短文案留空时，会沿用公告文案。
        </p>
      </li>
      <li>
        <strong>设置链接和展示范围</strong>
        <p>
          例如，推广资源库时，链接文字填「Explore the library」，跳转地址填 <code>/resources</code>
          。外部链接以 <code>https://</code>{' '}
          开头。发布前点「检查链接」确认落地页。纯文字公告请将两项都留空。
        </p>
        <p>
          可选全站、仅首页或指定页面。指定路径每行填一条。<code>/pricing</code> 只匹配定价页，
          <code>/blog/*</code> 包含博客首页和所有文章。
        </p>
      </li>
      <li>
        <strong>立即发布或定时展示</strong>
        <p>
          勾选「启用活动」，再点击「发布」（Publish）。开始时间留空表示立即展示，结束时间留空表示长期展示。只保存草稿不会更新官网。
        </p>
        <p>
          例如，要在周五 9:00 至 18:00
          展示，按本地时间填好起止时间，提前启用并发布即可。活动到期自动下线。想提前结束，取消勾选「启用活动」后重新发布。
        </p>
      </li>
      <li>
        <strong>排查为什么看不到横幅</strong>
        <p>
          先检查活动是否已启用并发布，再核对时间和页面范围。同一页只显示一条，优先级数字越大越优先。数字相同时，最近更新的活动优先。
        </p>
        <p>若允许访客关闭，关闭后该浏览器会记住选择。可以用无痕窗口检查展示效果。</p>
      </li>
      <li>
        <strong>查看效果，复用活动</strong>
        <p>
          在活动详情查看曝光量、点击量和点击率（点击量 ÷
          曝光量）。仅统计同意分析的访客，测试环境不采集数据。
        </p>
        <p>
          下次做相似活动时，可复制原活动，更新文案、链接和日期。副本默认停用，确认后重新勾选「启用活动」并发布。
        </p>
      </li>
    </ol>
  )
}

export function BannerGuide() {
  const dialog = useRef<HTMLDialogElement>(null)
  const pathname = usePathname()
  // Payload also mounts the collection description on the create and edit screens.
  if (!pathname?.replace(/\/+$/, '').endsWith('/collections/banners')) return null
  return (
    <section className="campaign-guide" aria-label="Banner 使用指南">
      <div className="campaign-guide__bar">
        <h2>
          <svg
            aria-hidden="true"
            width="19"
            height="19"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinejoin="round"
          >
            <path d="M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14" />
          </svg>
          Banner 使用指南
          <small>向下滚动阅读</small>
        </h2>
        <button type="button" aria-haspopup="dialog" onClick={() => dialog.current?.showModal()}>
          <svg
            aria-hidden="true"
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M9 4H4v5m11-5h5v5M4 15v5h5m6 0h5v-5" />
          </svg>
          全屏查看
        </button>
      </div>
      <div
        className="campaign-guide__scroll"
        role="region"
        aria-label="使用步骤，可上下滚动"
        tabIndex={0}
      >
        <GuideContent />
      </div>
      <dialog className="campaign-guide__dialog" ref={dialog} aria-label="Banner 使用指南">
        <div className="campaign-guide__bar">
          <h2>Banner 使用指南</h2>
          <button type="button" onClick={() => dialog.current?.close()}>
            <svg
              aria-hidden="true"
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
            >
              <path d="M5 5l14 14M5 19 19 5" />
            </svg>
            退出全屏
          </button>
        </div>
        <div
          className="campaign-guide__scroll"
          role="region"
          aria-label="完整使用步骤"
          tabIndex={0}
        >
          <GuideContent />
        </div>
      </dialog>
    </section>
  )
}
