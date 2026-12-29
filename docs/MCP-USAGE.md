# MCP 调用指南

这是官网 CMS MCP 的日常使用文档。协议和权限设计见 [MCP 服务](MCP.md)；本文只说明如何创建凭据、连接客户端和调用工具。

## 1. 当前可用端点

| 环境   | 地址                            |
| ------ | ------------------------------- |
| 正式站 | `https://noumi.ai/api/mcp`      |
| 本地   | `http://localhost:3000/api/mcp` |

MCP 只在正式部署站和本地开发提供。Staging/Preview MCP 入口已停用。

协议为 MCP Streamable HTTP，JSON-RPC 2.0。端点无状态，不签发 `Mcp-Session-Id`；客户端应使用 `POST`，`GET`/`DELETE` 返回 405。

## 2. 创建 API Key

1. 登录正式站后台：`https://noumi.ai/admin`。
2. 进入 **MCP → MCP API Keys**，新建一条记录。
3. 填写 `label`，选择绑定用户和 `scopes`，保持 `enabled` 开启；需要时可设置 `expiresAt`。
4. 启用 **API Key** 并生成/复制 token。token 通常只显示一次。
5. 保存。客户端使用：

```http
Authorization: Bearer <MCP API Key>
```

不要使用后台用户密码或登录 Cookie。Key 绑定用户，最终权限为：

```text
Key scopes ∩ 绑定用户的 Payload access
```

### 推荐的 scope 组合

| 用途               | scopes                      |
| ------------------ | --------------------------- |
| 只读查询、内容审核 | `read`                      |
| 内容编辑（草稿）   | `read,write`                |
| 内容编辑并可发布   | `read,write,publish`        |
| 内容运营（含删除） | `read,write,publish,delete` |
| 媒体上传           | 在上面的基础上加 `media`    |
| 官网快照运维       | 在上面的基础上加 `ops`      |

`delete`、`publish`、`ops` 建议单独签发 Key，不要默认全部开启。

## 3. 客户端配置

### Claude Code

```bash
claude mcp add --transport http noumi-cms \
  https://noumi.ai/api/mcp \
  --header "Authorization: Bearer <MCP API Key>"
```

### 通用 JSON 配置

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

### MCP Inspector

```bash
npx @modelcontextprotocol/inspector
```

连接方式选择 **Streamable HTTP**，URL 填 `https://noumi.ai/api/mcp`，Header 添加：

```text
Authorization: Bearer <MCP API Key>
```

## 4. 用 curl 验证

先执行 `initialize`。所有请求都需要同时接受 JSON 和 SSE：

```bash
export MCP_URL="https://noumi.ai/api/mcp"
export MCP_KEY="<MCP API Key>"

curl -sS "$MCP_URL" \
  -H "Authorization: Bearer $MCP_KEY" \
  -H "content-type: application/json" \
  -H "accept: application/json, text/event-stream" \
  --data '{
    "jsonrpc": "2.0",
    "id": 1,
    "method": "initialize",
    "params": {
      "protocolVersion": "2025-11-25",
      "capabilities": {},
      "clientInfo": { "name": "curl", "version": "1.0.0" }
    }
  }'
```

预期返回 `serverInfo.name = noumi-cms`，`protocolVersion = 2025-11-25`。

列出工具：

```bash
curl -sS "$MCP_URL" \
  -H "Authorization: Bearer $MCP_KEY" \
  -H "content-type: application/json" \
  -H "accept: application/json, text/event-stream" \
  --data '{"jsonrpc":"2.0","id":2,"method":"tools/list","params":{}}'
```

调用工具统一使用：

```json
{
  "jsonrpc": "2.0",
  "id": 3,
  "method": "tools/call",
  "params": {
    "name": "<tool_name>",
    "arguments": {}
  }
}
```

### 查询当前身份

```bash
curl -sS "$MCP_URL" \
  -H "Authorization: Bearer $MCP_KEY" \
  -H "content-type: application/json" \
  -H "accept: application/json, text/event-stream" \
  --data '{
    "jsonrpc": "2.0",
    "id": 3,
    "method": "tools/call",
    "params": { "name": "cms_whoami", "arguments": {} }
  }'
```

返回当前 Key 的 `label`、`scopes`，以及绑定用户的 `id`、`roles`。

## 5. 常用工具示例

### 查看 CMS 结构

先看可访问的集合和全局：

```json
{
  "jsonrpc": "2.0",
  "id": 4,
  "method": "tools/call",
  "params": {
    "name": "cms_describe",
    "arguments": { "target": "all" }
  }
}
```

再查看某个集合字段：

```json
{
  "name": "cms_describe",
  "arguments": { "target": "collection", "slug": "blog-posts" }
}
```

### 查询内容

```json
{
  "jsonrpc": "2.0",
  "id": 5,
  "method": "tools/call",
  "params": {
    "name": "cms_find",
    "arguments": {
      "collection": "blog-posts",
      "where": { "_status": { "equals": "published" } },
      "limit": 10,
      "select": { "title": true, "slug": true, "_status": true }
    }
  }
}
```

需要读取草稿时传 `"draft": true`。结果过大时用 `select` 收窄字段或降低 `limit`。

### 创建草稿

```json
{
  "name": "cms_create",
  "arguments": {
    "collection": "blog-posts",
    "data": {
      "renderMode": "markdown",
      "slug": "mcp-example",
      "htmlCardTitle": "MCP 示例文章",
      "htmlCardDescription": "通过 MCP 创建的草稿",
      "markdownContent": "## 示例\n\n这是通过 MCP 创建的草稿内容。"
    }
  }
}
```

启用版本的集合默认保存为草稿，不会直接上线。

### 更新草稿

```json
{
  "name": "cms_update",
  "arguments": {
    "collection": "blog-posts",
    "id": 123,
    "data": { "htmlCardTitle": "更新后的标题" }
  }
}
```

`cms_update` 会忽略客户端传入的 `_status`；发布必须单独调用 `cms_publish`。

### 发布/下线

```json
{
  "name": "cms_publish",
  "arguments": {
    "collection": "blog-posts",
    "id": 123,
    "publish": true
  }
}
```

全局配置同理，传 `global` 而不是 `collection`/`id`。

### 删除

```json
{
  "name": "cms_delete",
  "arguments": {
    "collection": "blog-posts",
    "id": 123,
    "confirm": true
  }
}
```

必须显式传 `confirm: true`。不支持按条件批量删除；用户和 MCP Key 不能通过 MCP 删除。

### 上传媒体

```json
{
  "name": "cms_media_upload",
  "arguments": {
    "alt": "示例图片",
    "filename": "example.png",
    "mimeType": "image/png",
    "base64": "<base64 内容，不含 data: 前缀>"
  }
}
```

只接受图片，解码后最大 4 MiB。更大的文件请在后台处理。

### 查看快照状态

```json
{
  "name": "site_snapshot_status",
  "arguments": {}
}
```

需要 Key 具备 `ops` scope，且用户具备内容/法务角色。

### 查询官网页面变更

使用现有 `read` Key 即可。若客户端没有看到三个新工具，重新连接正式站 MCP，刷新工具列表。以下是 `tools/call` 的 `params` 示例。

昨天按模块统计，近七天只看 MCP 发布引起的更新，或查询定价页的完整记录，分别调用以下工具。

```json
{ "name": "page_changes_stats", "arguments": { "period": "yesterday", "groupBy": "module" } }
```

```json
{
  "name": "page_changes_list",
  "arguments": { "period": "last7", "source": "mcp", "changeType": "updated", "limit": 20 }
}
```

```json
{ "name": "page_changes_history", "arguments": { "url": "/pricing" } }
```

- 默认包含跟踪开始以来的记录。按北京时间选择 `period`（`today`、`yesterday`、`last7`、`last30`，近几天含今天），也可以另选 `from` 和/或 `to`（格式 `YYYY-MM-DD`，含起止日）。明细的 `effectiveAt` 为 UTC 首次核实时间。
- 可按 `source`（`deploy`、`cms`、`mcp`、`reconcile`）或 `changeType`（`new`、`updated`）筛选。统计和明细还支持精确匹配 `module`。
- 统计的 `groupBy` 支持 `module`（默认）、`day`、`source`。`totals` 对整个范围去重，`groups` 中每组按 `groupKey` 独立计算。`events` 是变更次数，`newPages` 是新增页数，`updates` 是更新次数，`updatedPages` 是去重更新页数，`changedPages` 是所有涉及网址的去重页数。跨日去重应直接使用 `totals`。
- 历史查询接受正式站绝对 URL 或以 `/` 开头的路径。忽略跟踪参数及锚点，保留资源库分页。`tracked` 表示曾经确认公开，`lastCheckedAt` 是最近核对时间。初始建档不产生新增记录。明细和历史均按入账顺序倒序，默认 20 条，最多 50 条。保持过滤条件不变，把 `nextBeforeId` 作为下一次的 `beforeId`，直到返回 `null`。
- `coverage` 反映全站核对进度。`trackingStartedAt` 之前的历史未补录，若为 `null` 则尚未初始化。`pendingPages` 包括等待重试或下次刷新的 `failedPages`。仍有待核对页面时，请在报告中注明数据可能尚未收齐。数据库不可用时返回错误，不能当作零变更。

## 6. 错误排查

| HTTP / 错误                  | 含义                         | 处理                               |
| ---------------------------- | ---------------------------- | ---------------------------------- |
| `401 missing_bearer_token`   | 没有 `Authorization: Bearer` | 检查 Header                        |
| `401 invalid_api_key`        | Key 不存在或已换新           | 重新复制 Key                       |
| `401 disabled_api_key`       | Key 被禁用                   | 后台开启或换 Key                   |
| `401 expired_api_key`        | Key 已过期                   | 延长过期时间或换 Key               |
| `403 insufficient_mcp_scope` | Key 缺少目标 scope           | 后台补 scope                       |
| `403 insufficient_cms_role`  | 绑定用户角色不允许           | 换绑定用户或调整角色               |
| `403 Origin not allowed`     | 浏览器 Origin 不在白名单     | 使用非浏览器客户端，或改用正式域名 |
| `405`                        | 使用了 GET/DELETE            | 改用 POST                          |
| `413`                        | 请求超过 4 MiB               | 拆分或使用后台                     |
| `unknown collection`         | 集合 slug 错误或不可暴露     | 先调用 `cms_describe`              |
| 结果被截断                   | 超过 256 KiB                 | 使用 `select` 或降低 `limit`       |

## 7. 安全操作

- 不要把 MCP Key 提交到 Git、写进前端代码或发给无关人员。
- Key 只绑定一个后台用户；停用该用户或删除 Key 会立即使凭据失效。
- `lastUsedAt` 在后台可见，最多每 5 分钟更新一次。
- 用户、角色和 Key 管理不在 MCP 工具面；只能在 Payload 后台操作。
- MCP 返回结果会移除 API Key、密码、session、reset token 等认证字段。
- 正式站 MCP 使用 Bearer API Key，不是 OAuth；需要接入只支持 OAuth 的客户端时再扩展 OAuth。
