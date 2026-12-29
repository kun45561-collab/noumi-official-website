# MCP 服务

官网后台的 MCP 端点，把 Payload 可管理内容以 MCP Streamable HTTP 暴露给 AI 客户端。业务操作直接调用 Payload Local API，复用现有角色、字段权限、校验、版本和快照 hooks，不复制一套 CMS。

日常连接、创建 Key 和工具调用示例见 [MCP 调用指南](MCP-USAGE.md)。

## 端点

| 环境 | URL                             |
| ---- | ------------------------------- |
| 生产 | `https://noumi.ai/api/mcp`      |
| 本地 | `http://localhost:3000/api/mcp` |

MCP 只在正式部署站提供。旧的 Staging/Preview MCP 地址（包括 `preview.staging.noumi.ai`）已停用；不要继续分发或配置这些地址。

协议：MCP Streamable HTTP，JSON-RPC 2.0。当前 SDK 支持到 `2025-11-25`；端点无状态，不签发 `Mcp-Session-Id`，`GET`/`DELETE` 返回 405，`POST` 返回 JSON。

## 权限管理

MCP 使用后台 **MCP → MCP API Keys** 集合签发凭据。不要使用用户登录 Cookie，也不要把 token 写进仓库。

创建步骤：

1. 后台进入 `MCP → MCP API Keys`，新建 Key。
2. 选择绑定用户和 scopes，启用 `enabled`；需要时可设置 `expiresAt`。
3. 启用 API Key 并生成/复制一次 token。
4. 客户端使用 `Authorization: Bearer <token>`。

最终权限取交集：

```text
MCP 请求允许 = Key scopes ∩ 绑定用户的 Payload access
```

Key scope 是能力上限；即使用户是 admin，Key 没开 `publish` 也不能发布。关闭 Key 或让 Key 过期会立即拒绝请求；`lastUsedAt` 最多每 5 分钟刷新一次。

### Scopes

| Scope     | 允许的操作                                                                        |
| --------- | --------------------------------------------------------------------------------- |
| `read`    | `cms_describe`、`cms_find`、`cms_get`、全局读取、版本列表、预览地址、页面变更查询 |
| `write`   | `cms_create`、`cms_update`、全局更新、版本恢复                                    |
| `publish` | `cms_publish` 发布/下线                                                           |
| `delete`  | `cms_delete`                                                                      |
| `media`   | `cms_media_upload`                                                                |
| `ops`     | `site_snapshot_status`、`site_snapshot_refresh`；仍需内容/法务角色                |

建议按用途拆 Key，不要把 `read/write/publish/delete/ops` 全开给一个长期 Key。只读集成只发 `read`。

### 用户角色仍然生效

Key 绑定用户继续受现有 Payload access 控制：

- `admin`：全部后台能力。
- `content-editor`：营销内容新增/更新/删除。
- `legal-editor`：法律页面更新。
- `translator`：内容/法务更新，不能新增。
- `viewer`：只读角色；实际可读资源仍按现有 access 规则。

`users`、`mcp-api-keys` 不允许通过 MCP 写入；用户、角色、Key 签发留在后台 UI。

## 工具

| 工具                                             | 说明                                                        |
| ------------------------------------------------ | ----------------------------------------------------------- |
| `cms_whoami`                                     | 当前用户、角色、Key scope，排障用                           |
| `cms_describe`                                   | 列出集合/全局、字段和操作；先不带 slug，再按 slug 查字段    |
| `cms_find`                                       | 分页查询，支持 `where`、`sort`、`select`、`draft`、`locale` |
| `cms_get`                                        | 按 ID 读取                                                  |
| `cms_create`                                     | 创建；启用 drafts 的集合默认存草稿                          |
| `cms_update`                                     | 更新；默认只改草稿，`_status` 会被忽略                      |
| `cms_publish`                                    | 显式发布/下线，唯一允许改 `_status` 的工具                  |
| `cms_delete`                                     | 按 ID 删除，必须 `confirm=true`，不支持批量删除             |
| `cms_global_get` / `cms_global_update`           | 全局配置读取/更新                                           |
| `cms_versions_list` / `cms_versions_restore`     | 版本历史与恢复                                              |
| `cms_media_upload`                               | base64 图片上传，最大 4 MiB                                 |
| `cms_preview_url`                                | 生成带预览密钥的草稿地址                                    |
| `site_home_models_get`                           | 读取首页演示型号和版本，需要 `read` 或 `ops`                |
| `site_home_models_update`                        | 更新首页演示型号，需要 `ops` 和管理员角色                   |
| `page_changes_list`                              | 按北京时间日期、来源、模块和类型筛选页面变更明细            |
| `page_changes_stats`                             | 按模块、日期或来源统计上新、更新次数和去重页数              |
| `page_changes_history`                           | 按官网 URL 或路径查询该页变更历史和建档状态                 |
| `site_health`                                    | D1/R2 健康与 deployment revision                            |
| `site_snapshot_status` / `site_snapshot_refresh` | 快照状态与手动刷新                                          |

页面变更工具要求 Key 具备 `read` 且绑定有效后台角色，支持 `viewer`。工具只读 D1 日志及核对状态，不读取草稿、正文、访客信息或内部哈希。[统计口径](PAGE-CHANGE-LOG.md)和[查询示例](MCP-USAGE.md#查询官网页面变更)可用于日常报表。

写入规则：

- 版本集合的 `cms_create`/`cms_update` 默认 `draft=true`，不会直接改动线上内容。
- 发布必须调用 `cms_publish`；更新工具会移除客户端传入的 `_status`。
- 删除只接受 ID 和显式确认；`users`、`mcp-api-keys` 永远不可删。
- 媒体上传只接受 base64 图片，文件名不能带路径；更大的文件在后台处理。
- MCP 写操作会触发原有 Payload hooks，包括快照标脏。

## 客户端配置

```json
{
  "mcpServers": {
    "noumi-cms": {
      "type": "http",
      "url": "https://noumi.ai/api/mcp",
      "headers": {
        "Authorization": "Bearer <MCP API Key>"
      }
    }
  }
}
```

Claude Code：

```bash
claude mcp add --transport http noumi-cms \
  https://noumi.ai/api/mcp \
  --header "Authorization: Bearer <MCP API Key>"
```

MCP Inspector 可连接同一 URL，并在 Header 中填 `Authorization: Bearer <key>`。先调用 `cms_describe`，再按集合字段构造 `cms_create`/`cms_update` 的 `data`。

## 安全边界

- 不接受 Cookie；浏览器请求带 `Origin` 时只允许正式站点、`www` 和本地回环，其他返回 403。
- 无状态、无 GET SSE，避免 session/长连接在 Worker 上失效。
- 单次请求上限 4 MiB；工具结果超过 256 KiB 会提示使用 `select` 缩小范围。
- 返回文档会移除 API Key、密码、session、reset token 等认证字段。
- 用户、角色、Key 管理不在 MCP 表面；HTML 模式字段继续受现有字段权限限制。
- 不记录 Authorization 或正文；仅记录必要的请求级错误。
- 当前是静态 Bearer API Key，不是 OAuth 2.1。需要 ChatGPT/Claude Web 等只支持 OAuth 的客户端时，再补受保护资源元数据和 OAuth 流程。

## 验证

```bash
# 本地启动
bun run mode:setup
bun run mode:start

# MCP 初始化
curl -sS http://localhost:3000/api/mcp \
  -H "Authorization: Bearer $MCP_KEY" \
  -H "content-type: application/json" \
  -H "accept: application/json, text/event-stream" \
  --data '{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2025-11-25","capabilities":{},"clientInfo":{"name":"curl","version":"1"}}}'
```

正式站发布后先检查 `/api/site/health` 的 `revision`，再对 `https://noumi.ai/api/mcp` 做一次 `initialize` 和 `tools/list`。MCP 不再提供 Staging/Preview 入口；测试请使用本地 `mode:start`，或在正式站使用独立测试 Key。

## 更新首页演示模型

在目标站点调用 `site_home_models_get`。保留返回的 `version`，编辑 `models` 中对应的位置，然后将整个 `{ version, models }` 交给 `site_home_models_update`。若提示版本冲突，请重新读取并只合并想改的型号。

`claude`、`gemini`、`gpt` 各保留两个型号，`deepseek` 保留一个。请使用 1 至 48 个字符的不同显示名称。首选型号为 `claude` 的第一项。这里不接收密钥或路由参数。

也可以进入当前站点的 [站点设置](/admin/globals/site-settings#home-model-settings)，在“首页演示模型”下点击“保存型号”。两种方式都按环境写入 R2。访客打开页面或重新打开模型菜单即可读取新名单，无需刷新快照或重新部署。
