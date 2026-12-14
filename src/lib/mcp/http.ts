/**
 * MCP HTTP 入口的协议级辅助函数。
 *
 * 目标协议：MCP SDK 1.32.x 支持的 2025-11-25 Streamable HTTP。
 * 无状态：不签发 Mcp-Session-Id，GET/DELETE 统一 405，POST 返回 JSON。
 */

/** 允许携带 Origin 的站点；不匹配时按 DNS rebinding 防护拒绝。 */
const DEFAULT_ALLOWED_ORIGINS = [
  'https://noumi.ai',
  'https://www.noumi.ai',
  'https://app.noumi.ai',
  'http://localhost:3000',
  'https://localhost:3000',
  'http://127.0.0.1:3000',
  'https://127.0.0.1:3000',
] as const

/** 本地回环端口允许任意端口，方便 mode 工具切换端口。 */
const LOOPBACK_ORIGIN_PATTERN = /^https?:\/\/(?:localhost|127\.0\.0\.1)(?::\d+)?$/i

/** 不需要 CORS 的响应头。 */
const BASE_HEADERS = {
  'Cache-Control': 'no-store',
  'X-Content-Type-Options': 'nosniff',
} as const

/**
 * 判断 Origin 是否允许。
 * @param origin 请求 Origin
 * @returns 是否允许
 */
function isAllowedOrigin(origin: string): boolean {
  return (
    (DEFAULT_ALLOWED_ORIGINS as readonly string[]).includes(origin) ||
    LOOPBACK_ORIGIN_PATTERN.test(origin)
  )
}

/**
 * 解析并校验请求 Origin。
 * - 没有 Origin 视为非浏览器客户端，允许继续；
 * - Origin 存在但不在白名单，返回 403。
 * @param request 当前请求
 * @returns 校验结果
 */
export function resolveRequestOrigin(
  request: Request,
): { allowed: true; origin: null | string } | { allowed: false; origin: string } {
  const origin = request.headers.get('origin')?.trim() || null

  if (!origin) {
    return { allowed: true, origin: null }
  }

  return isAllowedOrigin(origin) ? { allowed: true, origin } : { allowed: false, origin }
}

/**
 * 给响应追加 CORS 头。
 * @param response 原始响应
 * @param origin 已校验通过的 Origin
 * @returns 新响应
 */
export function withMcpCors(response: Response, origin: null | string): Response {
  if (!origin) {
    return response
  }

  const headers = new Headers(response.headers)
  headers.set('Access-Control-Allow-Origin', origin)
  headers.set('Access-Control-Allow-Methods', 'POST, OPTIONS')
  headers.set(
    'Access-Control-Allow-Headers',
    'Authorization, Content-Type, MCP-Protocol-Version, Mcp-Session-Id, Last-Event-ID',
  )
  headers.set('Access-Control-Max-Age', '86400')
  headers.set('Vary', 'Origin')

  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  })
}

/**
 * 生成 JSON-RPC 错误响应。
 * @param status HTTP 状态
 * @param code JSON-RPC 错误码
 * @param message 错误信息
 * @param extraHeaders 额外响应头
 * @returns HTTP 响应
 */
export function mcpJsonRpcError(
  status: number,
  code: number,
  message: string,
  extraHeaders: Record<string, string> = {},
): Response {
  return Response.json(
    {
      jsonrpc: '2.0',
      error: { code, message },
      id: null,
    },
    {
      status,
      headers: {
        ...BASE_HEADERS,
        ...extraHeaders,
      },
    },
  )
}

/**
 * 认证失败响应；带标准 Bearer challenge。
 * @param message 错误信息
 * @param code JSON-RPC 错误码
 * @returns 401 响应
 */
export function mcpUnauthorized(message: string, code = -32001): Response {
  return mcpJsonRpcError(401, code, message, {
    'WWW-Authenticate': 'Bearer realm="noumi-cms-mcp"',
  })
}

/**
 * 无状态服务不支持 GET SSE / DELETE session。
 * @returns 405 响应
 */
export function mcpMethodNotAllowed(): Response {
  return mcpJsonRpcError(405, -32000, 'Method not allowed. Use POST.', {
    Allow: 'POST, OPTIONS',
  })
}

/**
 * OPTIONS 预检响应。
 * @param origin 已校验通过的 Origin
 * @returns 204 响应
 */
export function mcpOptionsResponse(origin: null | string): Response {
  const headers = new Headers({
    ...BASE_HEADERS,
    Allow: 'POST, OPTIONS',
  })

  if (origin) {
    headers.set('Access-Control-Allow-Origin', origin)
    headers.set('Access-Control-Allow-Methods', 'POST, OPTIONS')
    headers.set(
      'Access-Control-Allow-Headers',
      'Authorization, Content-Type, MCP-Protocol-Version, Mcp-Session-Id, Last-Event-ID',
    )
    headers.set('Access-Control-Max-Age', '86400')
    headers.set('Vary', 'Origin')
  }

  return new Response(null, { status: 204, headers })
}

/**
 * 包装成功响应，追加缓存与安全头。
 * @param response MCP transport 响应
 * @returns 新响应
 */
export function withMcpResponseHeaders(response: Response): Response {
  const headers = new Headers(response.headers)

  for (const [key, value] of Object.entries(BASE_HEADERS)) {
    headers.set(key, value)
  }

  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  })
}
