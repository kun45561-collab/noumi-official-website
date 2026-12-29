import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'

import type { McpAuthContext } from './auth'
import { registerCmsTools } from './tools/cms'
import { registerPageChangeTools } from './tools/page-changes'
import { registerSiteTools } from './tools/site'

/** MCP server 名称；客户端会在 initialize 中看到。 */
export const MCP_SERVER_NAME = 'noumi-cms'

/** 给模型的使用说明；保持简短，详细规则在工具描述和 docs/MCP.md。 */
const MCP_INSTRUCTIONS = [
  'Noumi 官网 Payload CMS 管理端点。',
  '官网上新和更新以 page_changes_stats、page_changes_list、page_changes_history 为准。日期按北京时间计算，核对尚未完成时请注明。',
  '先调用 cms_describe 查看集合/全局和字段，再使用 cms_find/cms_get 查询。',
  '编辑内容默认保存草稿；上线必须显式调用 cms_publish。',
  '删除必须传 confirm=true，且不支持批量删除。',
  '用户、角色、API Key 管理不在 MCP 暴露；不要尝试提交密码或 token 字段。',
  '所有操作同时受 MCP API Key scope 和后台用户角色限制。',
].join('\n')

/**
 * 为一个已认证请求创建 MCP Server。
 * 每次请求独立创建，保持无状态；CMS 内容通过 Payload Local API 访问，页面变更只读 D1。
 * @param auth 认证上下文
 * @returns McpServer
 */
export function createNoumiMcpServer(auth: McpAuthContext): McpServer {
  const server = new McpServer(
    {
      name: MCP_SERVER_NAME,
      version: process.env.NEXT_PUBLIC_BUILD_REVISION || 'dev',
    },
    {
      capabilities: { tools: {} },
      instructions: MCP_INSTRUCTIONS,
    },
  )

  registerCmsTools(server, auth)
  registerPageChangeTools(server, auth)
  registerSiteTools(server, auth)

  return server
}
