# 官网页面变更日志

正式站 D1 的 `page_change_logs` 是新增数、更新次数和更新页数的唯一统计表。每条记录对应一次经过公开页面核对的内容变化。表只追加，不按天覆盖。日志不保存正文、凭据或访客数据。可通过[官网 MCP 的三个只读工具](MCP-USAGE.md#查询官网页面变更)或受控 D1 权限查询，前台没有公开查询接口。

## 统计口径

- `url` 为正式站绝对地址。资源库中进入 Sitemap 的分页各算一个地址，排除跟踪参数、预览地址和系统路径。以 URL 为身份，换成新地址算新增，原地址恢复时沿用历史。
- `module` 主要按路径首段归类，首页为 `home`，公告和表情包分别为 `whats-new` 和 `memes`，案例库和 Playbook 归入 `use-cases`。
- 首次启用时为当前页面建立基线，不补写历史或产生新增。之后首次确认公开的地址记为 `new`，已知地址指纹改变记为 `updated`。跳转、404、410 和草稿不构成公开新增或更新。相同内容再次部署不计，回滚到不同于当前版本的内容计一次更新。
- `changed_fields` 是 JSON 数组，涉及标题、描述、H1、正文、媒体属性及链接。对比匿名请求返回的 HTML，忽略脚本、样式、公共导航、页脚和统一 CTA。仅客户端加载的内容、纯样式和保持同一地址与属性的媒体文件替换无法识别。
- `effective_at` 用 UTC 存储 Worker 首次核对到变更的时间，可能晚于实际对外生效时间。按北京时间统计时加 8 小时。
- `source` 表示触发核对的发布来源。Worker 版本更换记为 `deploy`，Payload 发布或 MCP 写入分别记为 `cms` 和 `mcp`，无法关联到新版本的巡检记为 `reconcile`。可用 `release_id` 关联 `page_change_runs` 查看部署版本和 CMS 内容代次。

同页每次核对到变化都独立计数。刷新任务通过 R2 条件写入互斥，释放刷新锁前优先检查目标页及相关列表页。未完成的核对和其他地址通过后台任务分批处理。遇到刷新冲突时，发布钩子会在仍有待刷新内容时短暂重试。多次发布若在同一页完成核对前互相覆盖，或多次写入合并为同一快照，只能确认最终可见的版本，来源也可能归到同批的最后一次写入。首次建立基线期间应避免同时改动内容。

## 上线与核对

随已授权的生产发布先执行迁移 `20261228_100000_page_changes`，再部署 Worker。只有正式环境、正式快照来源地址和 Worker 版本绑定同时满足时才开启。预览和本地不写生产日志。新增原生路由时检查 `src/lib/site/page-changes/inventory.ts` 与快照清单的并集覆盖该地址。

现有 release 流程刷新快照后自动分批核对。内部 POST `/api/site/page-changes/scan` 只接受独立的快照刷新令牌，不接受用户指定 URL 或来源。Cron 每五分钟接续待查任务，在发现 Worker 版本变化或超过一天未核对时强制刷新。暂时失败的地址在一轮内最多尝试三次，后续刷新可重试。遇到失败先检查 Worker 日志和以下查询，修复后通过已有发布验证流程重新核对，不要清空基线。

```sql
SELECT url, attempts, checked_at, baseline
FROM page_change_state WHERE pending = 1
ORDER BY attempts DESC, priority DESC;
```

## 报表查询

按北京时间统计，每天同一页先上线再更新两次，会得到一次新增、两次更新、一个更新页。

```sql
SELECT date(effective_at, '+8 hours') AS day,
       sum(change_type = 'new') AS new_pages,
       sum(change_type = 'updated') AS updates,
       count(DISTINCT CASE WHEN change_type = 'updated' THEN url END) AS updated_pages
FROM page_change_logs
GROUP BY day ORDER BY day DESC;
```

按 URL 查询完整历史，绑定正式站绝对地址作为参数。

```sql
SELECT url, module, change_type, datetime(effective_at, '+8 hours') AS shanghai_time,
       source, changed_fields, release_id
FROM page_change_logs WHERE url = ? ORDER BY effective_at DESC, id DESC;
```
