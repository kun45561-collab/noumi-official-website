'use client'

import { useAuth } from '@payloadcms/ui'
import { useEffect, useState } from 'react'

import type { User } from '@/payload-types'
import {
  homeModelEndpoint,
  normalizeHomeModels,
  providers,
  type HomeModels,
  type HomeModelSettings,
  type HomeModelProvider,
} from '@/lib/site/home-model-options'

import './HomeModelSettings.css'

const labels = { claude: 'Claude', gemini: 'Gemini', gpt: 'GPT', deepseek: 'DeepSeek' }

function ModelEditor() {
  const [saved, setSaved] = useState<HomeModelSettings | null>(null)
  const [draft, setDraft] = useState<HomeModels | null>(null)
  const [pending, setPending] = useState(true)
  const [message, setMessage] = useState('')
  const [conflict, setConflict] = useState(false)
  const [reloadCount, setReloadCount] = useState(0)

  useEffect(() => {
    const request = new AbortController()
    const { signal } = request
    fetch(homeModelEndpoint, { cache: 'no-store', signal })
      .then((response): Promise<HomeModelSettings> => {
        if (!response.ok) throw new Error()
        return response.json()
      })
      .then((value) => {
        if (signal.aborted) return
        setSaved(value)
        setDraft(value.models)
        setConflict(false)
      })
      .catch(() => {
        if (!signal.aborted) setMessage('暂时无法读取名单，请重试。')
      })
      .finally(() => {
        if (!signal.aborted) setPending(false)
      })
    return () => request.abort()
  }, [reloadCount])

  function reload() {
    setPending(true)
    setMessage('')
    setReloadCount((count) => count + 1)
  }

  function edit(provider: HomeModelProvider, slot: number, name: string) {
    if (!draft) return
    setDraft({ ...draft, [provider]: draft[provider].map((item, i) => (i === slot ? name : item)) })
    if (!conflict) setMessage('')
  }

  async function save() {
    if (!saved || !draft || pending || conflict) return
    const models = normalizeHomeModels(draft)
    if (!models) {
      setMessage('请填写七个不同的型号。每个型号最多 48 个字符，请勿使用尖括号或控制字符。')
      return
    }
    setPending(true)
    setMessage('')
    try {
      const response = await fetch(homeModelEndpoint, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ models, version: saved.version }),
      })
      if (response.status === 409) {
        setConflict(true)
        setMessage('其他人已更新名单。请先复制要保留的内容，再重新读取。')
        return
      }
      if (response.status === 403 || response.status === 401) {
        setMessage('无法保存，请确认已用管理员账号登录当前站点。')
        return
      }
      if (!response.ok) throw new Error()
      const value: HomeModelSettings = await response.json()
      setSaved(value)
      setDraft(value.models)
      setMessage('已保存，重新打开首页模型菜单即可查看。')
    } catch {
      setMessage('暂时无法保存，输入内容已保留。')
    } finally {
      setPending(false)
    }
  }

  const dirty = draft && JSON.stringify(draft) !== JSON.stringify(saved?.models)
  return (
    <section
      className="home-model-settings"
      id="home-model-settings"
      aria-labelledby="home-model-title"
    >
      <h3 id="home-model-title">首页演示模型</h3>
      <p>仅更新首页对话框中的型号，不影响产品配置。</p>
      {draft && (
        <div className="home-model-settings__fields">
          {providers.map((provider) => (
            <div key={provider}>
              <strong>{labels[provider]}</strong>
              {draft[provider].map((name, i) => (
                <input
                  key={i}
                  aria-label={labels[provider] + ' 型号 ' + (i + 1)}
                  autoComplete="off"
                  spellCheck={false}
                  disabled={pending}
                  type="text"
                  maxLength={48}
                  value={name}
                  onChange={(e) => edit(provider, i, e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault()
                      e.stopPropagation()
                    }
                  }}
                />
              ))}
            </div>
          ))}
        </div>
      )}
      <div className="home-model-settings__actions">
        <button type="button" disabled={!dirty || pending || conflict} onClick={save}>
          保存型号
        </button>
        <button type="button" disabled={pending} onClick={reload}>
          重新读取
        </button>
        <span role="status">{pending ? (saved ? '处理中…' : '读取中…') : message}</span>
      </div>
    </section>
  )
}

export function HomeModelSettings() {
  const { user } = useAuth<User>()
  return user?.roles?.includes('admin') ? <ModelEditor /> : null
}
