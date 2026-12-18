---
name: noumi-seo-release
description: 官网 PR、内容发布和域名/host 变更前的 SEO、索引、sitemap、canonical、404、Cloudflare Builds 门禁。用于避免重复 host、未收录、canonical 被抢和构建红灯仍合并。
---

# Noumi 官网发布 SEO 门禁

每个官网 PR、内容批量发布、域名/host/重定向变更都按本流程执行。  
不要只看代码或只看 GSC 截图；必须同时检查 **apex、www、其他 noumi.ai host、sitemap、GSC、Cloudflare Builds**。

## 0. 先定范围和事实

- 确认目标分支、PR 目标分支、工作区是否有别人的未提交改动；不要覆盖。
- 确认这次改动是否包含：新页面、批量内容、重定向、canonical、robots、sitemap、host、下载文件。
- 先列“允许的 host”：
  - `noumi.ai`
  - `www.noumi.ai`
  - `app.noumi.ai`
  - `staging.noumi.ai` / 必要的分支 Preview
- 出现任何其他 `*.noumi.ai` 自定义域，视为 host 变更事故，先查 Cloudflare Custom Domains / DNS / Audit Log。
- `home.noumi.ai` 这类别名必须 301 到 apex，或 410；不能 200 提供官网副本。
- 不要删除 `*.noumi.ai` 通配 DNS；它会同时承载 Preview。

## 1. 本地代码门禁

在 PR 的准确 commit 上运行：

```bash
git status --short --branch
bun run test:int
bunx tsc --noEmit
bun run build
bun run build:worker-preview
bunx prettier --check <changed files>
bun run lint
```

- `build` 通过不代表 Cloudflare 能构建；`build:worker-preview` 也必须通过。
- 新增/修改的下载文件、图片、PDF、docx、md、drawio 必须逐个确认存在且可访问。
- 新页面如果有 `robots: { index: false }`，必须确认它不在 sitemap 中；不能同时 noindex + sitemap。
- 旧短链替换要检查渲染输出，不只看源码：旧 `/s/<code>` 不应再出现在页面里，新目标必须 200。
- 如果构建出现 warning，先判断是否本次引入；不要用“构建成功”掩盖新 warning。

### sitemap 维护（合并前必查）

- sitemap 由 `src/app/sitemap.ts` 运行时生成（`dynamic = 'force-dynamic'`，每次请求读 CMS）；不要新增/提交静态 `sitemap.xml`，也不要手改线上 XML。
- 博客、对比页、案例库的 `lastmod` 自动跟随 CMS `updatedAt`，改这些内容不需要动代码。
- 以下页面用**手写修订日期常量**，改了对应页面/模板/资源后必须把常量改成上线日期，否则 `lastmod` 不动：
  - `revised`（`src/app/sitemap.ts`）：首页、`/about`、`/compare`、`/contact`、`/faqs`、`/links`、`/pricing`、`/privacy`、`/security`、`/terms`、`/use-cases/brd`
  - `FEATURE_HUB_UPDATED`（`src/lib/site/feature-hub.ts`）：`/features`
  - `FEATURE_TEMPLATE_UPDATED`（`src/lib/site/legacy-feature.ts`）：旧功能页模板
  - `resourceLastModified`（`src/lib/site/free-library.ts`）：全部 `/resources/*`
- 新增固定路由必须加进 `src/app/sitemap.ts` 的静态路径数组；CMS 新增的博客/对比/案例/资源自动进入，不需要登记。
- `lastmod` 只能写真实内容修订时间；不要用 `new Date()`、构建时间或请求时间。
- 输出格式固定为 `YYYY-MM-DDTHH:mm:ss.sssZ`。常量只写 `YYYY-MM-DD` 也可以，生成时统一补 `T00:00:00.000Z`；不要混用其他格式。
- 每条 URL 都必须有 `lastmod`（取不到日期时兜底基线），条数必须与 URL 数一致。

## 2. Cloudflare Builds 门禁

- PR 的 `Workers Builds` 必须 **success** 才能合并。
- 红灯时先停止合并，记录 build ID，并取构建日志。
- 本地 `bun run build:worker-preview` 通过、远端仍失败，不等于可以合并；这通常是 CI 环境/凭据/Builds 配置问题，必须让维护者确认。
- 不要用 `wrangler deploy` / `versions deploy` 绕过红灯去直接改生产，除非用户明确授权。
- 合并后验证：
  - Cloudflare Builds success
  - `/api/site/health` 的 `healthy`、`environment`、`revision`
  - `noumi.ai/sitemap.xml` 与目标提交一致
  - sitemap 的 `lastmod` 全为完整时间、条数一致：

    ```bash
    curl -sS "https://noumi.ai/sitemap.xml?cb=$(date +%s)" -o /tmp/sitemap.xml
    grep -c '<loc>' /tmp/sitemap.xml     # URL 数
    grep -c '<lastmod>' /tmp/sitemap.xml # 必须与上一行相等
    grep -cE '<lastmod>[0-9]{4}-[0-9]{2}-[0-9]{2}</lastmod>' /tmp/sitemap.xml # 必须为 0
    ```

  - 线上生效有构建延迟（2026-12 实测合并后约 10 分钟），用带 `cb` 的请求确认；不要把合并时间当部署完成。

- 发布后必须验证**实际生产 HTML**，不能只看 PR 预览或版本预览。R2 HTML 快照和边缘缓存可能继续返回旧内容：
  - 看响应头是否 `x-official-snapshot: hit`、`cf-cache-status: HIT`
  - 旧短链、旧导航或旧文件仍出现时，删除对应 HTML 快照对象，例如
    `wrangler r2 object delete official-website-bucket/official-site-snapshots/html/use-cases-library/brd/index.html --remote -y`
  - 只删受影响路径；不要批量清空快照，除非明确批准
  - 边缘缓存 `s-maxage=300`，删除后等待或按运维流程 purge，再用无 query 的生产 URL 复核

## 3. 线上 SEO 全量检查

至少检查：

```bash
curl -sS https://noumi.ai/sitemap.xml
curl -sS https://noumi.ai/robots.txt
```

对 sitemap 中的 URL 检查：

- HTTP 200，不是 404/5xx/意外重定向
- `<link rel="canonical">` 指向自身 apex
- 只有一个 `<meta name="robots">`，且不是 noindex
- title、H1 存在
- 不是“200 但 canonical 指向另一页”的重复页
- 不应出现在 sitemap 的 noindex/下载/内部页面确实没有出现

专项检查：

- **404**：不能 canonical 到首页；不能同时输出 `noindex` 和 `index, follow`；title 不能是首页标题。
- **旧 `.html`**：`/invite.html`、`/resources/blog.html`、`/company/pricing.html` 等必须 301 到有效页面，不能 404 + homepage canonical。
- **分页**：`?page=N` 越界不能 200 却 canonical 到最后一页；应 301/404/410。
- **过滤页**：`?q=`、`?category=`、`?type=` 要么 noindex，要么 canonical 自洽；不要既 canonical 到 hub 又 index。
- **host**：`home`、`e` 等旧 host 不得返回 200 官网副本；应 301/410。
- **`www`**：除明确例外（如 `/auth` 回首页）外 301 到 apex；不要丢 query。
- **产品站**：`app.noumi.ai/robots.txt` 应是有效 robots；内部 `/.noumi/*`、`/api/*`、`/auth/*` 不应被 Google 当内容抓取。

## 4. 用 GSC 验证，不要猜

使用维护者提供的只读 Service Account，密钥只放本机权限文件，绝不提交 Git：

```bash
export GOOGLE_APPLICATION_CREDENTIALS="$PWD/.local/google-search-console-service-account.json"
```

检查：

- 属性必须是 `sc-domain:noumi.ai`（domain property），不是单个 URL 前缀。
- 用 URL Inspection 查新增/变更 URL，以及 `home`、`www`、`e` 的代表 URL。
- 区分 GSC 原因：
  - `备用网页（适当规范标记）`：canonical 指向别处，未收录
  - `已发现 - 尚未抓取`：发现但未抓
  - `已抓取 - 尚未编入索引`：抓了但质量/重复
  - `已编入索引`：真的收录
- **不要用“60 条已发现”代表 616 条总未收录**；必须按原因和 host 分开统计。
- 不要只抽查 sitemap apex 就下结论；必须查同名 `home`/`www` 映射，确认 Google 是否把别名收录并选为 canonical。
- GSC 的“移除”只对输入的前缀生效：
  - 移除 `https://home.noumi.ai/`（前缀）不会影响 `noumi.ai`。
  - 永远不要对 apex 提交移除。
- 301 后等待重新抓取；不要声称“立即从索引删除”。

## 5. 内容批量发布专项

- 一次发布大量 URL 时，分批、从已收录 hub 加内链；不要只靠 sitemap。
- 检查 `/resources`、`/use-cases-library` 等 hub 的分页是否覆盖全部新页。
- 新资源页应出现在可抓取的 `<a href>` 中，不是只存在于 sitemap。
- sitemap 的 `lastmod` 只能是真实内容更新时间；不要用请求时间/构建时间。
- 已删除内容应 410/301，并从 sitemap 移除；不能留下 200 空壳或 404 死链。

## 6. 合并与发布

- 只有本地门禁 + PR Builds 绿 + SEO 抽样通过才合并；第 1 节的 sitemap 维护项（常量日期、新路由登记）必须逐条核对。
- 合并后重新跑线上检查，不沿用预览 URL 的结论。
- 记录：提交、Build ID、host 状态、sitemap 数量、GSC 抽样结果。
- 若发现新 host、canonical 被抢或 sitemap 404：停止继续发布，先清理 host/索引，再恢复内容发布。

## 7. 每次事故后追加教训

每次发现新问题，把**可复现的检查**追加到本文件，不要只写“以后注意”：

- 现象：
- 影响范围（host/URL 数量/GSC 原因）：
- 根因：
- 新增的检查命令：
- 合并前必须满足的条件：

## 已知教训（2026-12）

- `home.noumi.ai` 早在 2026-10-10 前就存在，不是某次 agent 创建；本机记录只能证明它当时是官网 Worker 的 Custom Domain。未知 host 不能只靠代码假设不存在。
- 同一份官网通过不同 host 提供时，Google 可能把别名 URL 收录并把 **别名自己** 选为 canonical，导致 apex 对应页留在“已发现未抓取”。必须审计别名 host，不只审计 sitemap 的 apex URL。
- 404 回退会继承根布局的首页 canonical/title/robots；这会制造 soft 404/重复页。修完 404 后必须用真实 404 URL 复测。
- GSC 报表是历史聚合，URL Inspection 是另一个快照；必须看 `coverageState`、`googleCanonical`、`userCanonical`、`lastCrawlTime`，不能只看报告数字。
- Cloudflare Builds 红灯时，不要用“本地 build 通过”或手动 `versions upload` 代替合并门禁；先拿 Build ID/日志，再决定。
