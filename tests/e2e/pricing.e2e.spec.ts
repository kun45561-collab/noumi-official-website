import { readFileSync } from 'node:fs'
import { randomBytes } from 'node:crypto'

import { expect, test } from '@playwright/test'

import { login } from '../helpers/login'

const BASE = 'http://localhost:3000'

/** 管理员凭据（由 mode:setup 写入 local.admin.json）。 */
function adminCredentials(): { email: string; password: string } {
  return JSON.parse(readFileSync('.local/infra/local.admin.json', 'utf8')) as {
    email: string
    password: string
  }
}

/** 获取管理员 JWT。 */
async function adminToken(): Promise<string> {
  const response = await fetch(`${BASE}/api/users/login`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(adminCredentials()),
  })
  if (!response.ok) throw new Error(`管理员登录失败: HTTP ${response.status}`)
  const data = (await response.json()) as { token?: string }
  if (!data.token) throw new Error('管理员登录未返回 token')
  return data.token
}

/** 创建一次性的 MCP API Key。 */
async function createMcpKey(): Promise<{ id: number; apiKey: string }> {
  const token = await adminToken()
  const credentials = adminCredentials()
  const users = (await fetch(
    `${BASE}/api/users?where[email][equals]=${encodeURIComponent(credentials.email)}&limit=1`,
    { headers: { authorization: `JWT ${token}` } },
  ).then((r) => r.json())) as { docs?: Array<{ id: number }> }
  const userId = users.docs?.[0]?.id
  if (!userId) throw new Error('未找到本地管理员用户')

  const apiKey = `nlm_e2e_${randomBytes(12).toString('hex')}`
  const created = (await fetch(`${BASE}/api/mcp-api-keys`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: `JWT ${token}` },
    body: JSON.stringify({
      label: 'e2e-pricing',
      user: userId,
      scopes: ['read', 'write', 'publish'],
      enabled: true,
      enableAPIKey: true,
      apiKey,
    }),
  }).then((r) => r.json())) as { doc?: { id: number; apiKey?: string } }
  if (!created.doc?.id) throw new Error('创建 MCP Key 失败')
  return { id: created.doc.id, apiKey: created.doc.apiKey || apiKey }
}

/** 删除一次性 MCP API Key。 */
async function deleteMcpKey(id: number): Promise<void> {
  const token = await adminToken()
  await fetch(`${BASE}/api/mcp-api-keys/${id}`, {
    method: 'DELETE',
    headers: { authorization: `JWT ${token}` },
  })
}

/** 调用 MCP 工具并校验返回未报错。 */
async function mcpCall(apiKey: string, name: string, args: unknown): Promise<void> {
  const response = await fetch(`${BASE}/api/mcp`, {
    method: 'POST',
    headers: {
      authorization: `Bearer ${apiKey}`,
      'content-type': 'application/json',
      accept: 'application/json, text/event-stream',
    },
    body: JSON.stringify({
      jsonrpc: '2.0',
      id: 1,
      method: 'tools/call',
      params: { name, arguments: args },
    }),
  })
  const text = await response.text()
  if (!response.ok || text.includes('"isError":true')) {
    throw new Error(`MCP ${name} 失败: HTTP ${response.status} ${text.slice(0, 300)}`)
  }
}

/** 将 pricing-page 全局恢复到种子默认值并发布。 */
async function restorePricingDefaults(apiKey: string): Promise<void> {
  await mcpCall(apiKey, 'cms_global_update', {
    global: 'pricing-page',
    data: { intro: { title: 'Choose your Noumi plan' }, layout: { accent: 'cobalt' } },
  })
  await mcpCall(apiKey, 'cms_publish', { global: 'pricing-page', publish: true })
}

test.describe('Pricing page (CMS-managed)', () => {
  test('renders CMS content and switches billing period in the browser', async ({ page }) => {
    const consoleErrors: string[] = []
    page.on('console', (message) => {
      if (message.type() === 'error') consoleErrors.push(message.text())
    })

    await page.goto(`${BASE}/pricing`)

    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Choose your Noumi plan')
    await expect(page.locator('article.plan')).toHaveCount(3)
    await expect(page.locator('#pro-price')).toHaveText('$12.50')
    await expect(page.locator('#max-price')).toHaveText('$66.67')

    await page.getByRole('button', { name: 'Monthly', exact: true }).click()
    await expect(page.locator('#pro-price')).toHaveText('$14.99')
    await expect(page.locator('#max-price')).toHaveText('$79.99')
    await expect(page.locator('#billing-announcement')).toHaveText('Monthly billing selected')

    await page.getByRole('button', { name: /Yearly/ }).click()
    await expect(page.locator('#pro-price')).toHaveText('$12.50')

    await page.locator('summary', { hasText: 'How is the yearly price calculated?' }).click()
    await expect(page.locator('.faq details').first()).toContainText(
      '$149.99 for Pro and $799.99 for Max.',
    )

    await expect(page.locator('#credit-pack')).toContainText('1,000 credits for $10.00')
    await expect(page.locator('a[data-analytics-cta-id="pricing_credit_pack_buy"]')).toBeVisible()
    await expect(
      page.locator('a[data-analytics-cta-id="pricing_pro_get_started"]'),
    ).toHaveAttribute('data-analytics-event', 'official_cta_clicked')
    await expect(
      page.locator('a[data-analytics-cta-id="pricing_pro_get_started"]'),
    ).toHaveAttribute('href', /\/auth$/)

    const jsonLd = await page.evaluate(() => {
      const script = document.querySelector('script[type="application/ld+json"]')
      return script?.textContent ? JSON.parse(script.textContent) : null
    })
    const graph = (jsonLd?.['@graph'] ?? []) as Array<Record<string, unknown>>
    const application = graph.find((node) => node['@type'] === 'SoftwareApplication') as
      | { offers?: Array<{ price: string }> }
      | undefined
    expect(application?.offers?.map((offer) => offer.price)).toEqual(
      expect.arrayContaining(['149.99', '799.99']),
    )
    expect(graph.some((node) => node['@type'] === 'FAQPage')).toBe(true)

    expect(consoleErrors).toEqual([])

    await page.setViewportSize({ width: 390, height: 844 })
    await page.reload()
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    )
    expect(overflow).toBeLessThanOrEqual(0)
  })

  test('MCP draft edit stays off live page; publish updates it without deploy', async ({
    page,
  }) => {
    const key = await createMcpKey()
    const draftTitle = 'Choose your Noumi plan (E2E)'

    try {
      await mcpCall(key.apiKey, 'cms_global_update', {
        global: 'pricing-page',
        data: { intro: { title: draftTitle }, layout: { accent: 'brand' } },
      })

      await page.goto(`${BASE}/pricing`)
      await expect(page.getByRole('heading', { level: 1 })).toHaveText('Choose your Noumi plan')
      await expect(page.locator('main.noumi-pricing')).toHaveAttribute('data-accent', 'cobalt')

      await mcpCall(key.apiKey, 'cms_publish', { global: 'pricing-page', publish: true })

      await expect(async () => {
        await page.reload()
        await expect(page.getByRole('heading', { level: 1 })).toHaveText(draftTitle)
      }).toPass({ timeout: 30_000 })
      await expect(page.locator('main.noumi-pricing')).toHaveAttribute('data-accent', 'brand')
    } finally {
      await restorePricingDefaults(key.apiKey)
      await deleteMcpKey(key.id)
    }

    await expect(async () => {
      await page.goto(`${BASE}/pricing`)
      await expect(page.getByRole('heading', { level: 1 })).toHaveText('Choose your Noumi plan')
    }).toPass({ timeout: 30_000 })
  })

  test('admin editor renders the pricing global fields', async ({ page }) => {
    const credentials = adminCredentials()
    await login({ page, serverURL: BASE, user: credentials })

    await page.goto(`${BASE}/admin/globals/pricing-page`)
    await expect(page).toHaveURL(/\/admin\/globals\/pricing-page(\?.*)?$/)
    await expect(page.getByRole('heading', { name: 'Pricing Page' }).first()).toBeVisible()
    await expect(page.getByText('主标题（H1）').first()).toBeVisible()
    await expect(page.getByText('套餐列数（桌面端）').first()).toBeVisible()
    await expect(page.getByRole('heading', { name: /套餐卡片/ }).first()).toBeVisible()
    await expect(page.getByRole('heading', { name: '企业版区块' }).first()).toBeVisible()
    await expect(page.getByRole('heading', { name: /页面分节/ }).first()).toBeVisible()
  })
})
