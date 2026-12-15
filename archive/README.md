# 七都档案馆 · 统一搜索索引

把 B 站视频、贴吧主题帖、本站周边/活动/企划放进同一个 SQLite 索引，并提供：

- 管理/采集：`archive/crawl.js`
- 命令行搜索：`archive/search.js`
- 站点接口：`/api/archive/search`、`/api/archive/status`
- 搜索页：`/archive.html`

索引文件在 `data/archive/index.db`（不入库，已在 `.gitignore` 里）。

## 表结构

`items` 保存统一字段：`source / source_id / type / title / summary / author /
published_at / url / cover / tags / extra`，`source` 目前有：

- `bilibili`：视频（标题、简介、UP、播放/点赞/收藏/弹幕、标签）
- `tieba`：主题帖列表（标题、作者、回复数、浏览数、最后回复时间）
- `own`：本站 works / events / projects / updates

`items_fts` 是 FTS5 全文索引，使用 `trigram` 分词器：
3 个字符以上走 FTS，1～2 个字符会自动回退到 `LIKE` 扫描；
多个关键词用空格分隔时按 AND 组合。`meta` 表记录增量采集进度。

## 采集命令

```bash
# 本站数据（随时可重跑，幂等 upsert）
node archive/crawl.js own

# B 站：首次全量/指定区间
node archive/crawl.js bilibili \
  --keywords "永远的7日之都,永远的七日之都,7日之都,七日之都" \
  --from 2016-01-01 --to 2026-12-15 \
  --window-days 30

# B 站：之后增量（从上次结束时间往前重叠 2 天）
node archive/crawl.js bilibili --incremental

# 贴吧：需要登录 Cookie（只放在环境变量里，不写入索引）
TIEBA_BDUSS=... node archive/crawl.js tieba \
  --forum 永远的7日之都 --start-page 1 --max-pages 20

# 查看收录量
node archive/crawl.js stats

# 直接搜
node archive/search.js "七都 箱庭" --source bilibili --limit 10
```

B 站接口单次搜索最多返回约 1000 条结果，所以采集器会按投稿时间递归切片：
一个窗口命中 1000 条就二分时间范围，直到每个窗口能完整翻页；贴着极小窗口
仍然撞上 1000 条时会在日志里标 `capped`，不会假装已经收全。

## 站点接口

```http
GET /api/archive/search?q=七都&limit=20&offset=0&source=bilibili,tieba,own
GET /api/archive/status
```

搜索页：`https://f7goods.com/archive.html`（静态页，直接调上面两个接口）。

## 部署注意

- `better-sqlite3` 已加入 `package.json`，版本 `12.6.2`，支持 Node 20～25。
- 服务器执行 `npm ci --omit=dev`。如果运行环境是 Node 20 + glibc x64，
  一般会直接拿预编译包；Alpine 容器需要构建工具，或改用 `node:20-bookworm-slim`。
- 先跑 `node archive/crawl.js own`，再按需跑 B 站区间。建议第一次先跑最近
  30 天验证，再逐步把 `--from` 往前推，避免一开始就长时间占用接口配额。
- 服务器 2C2GB 足够：采集是纯 HTTP + SQLite，限制好节流（默认 1200ms/请求）即可。

## 当前限制

- 贴吧只收主题帖列表；正文楼层和楼中楼还没进索引。
- 贴吧接口需要 `TIEBA_BDUSS`，无 Cookie 时会直接报错退出；本机尚未用真实账号
  验证过 2026 年的贴吧接口是否仍接受这套旧客户端签名。
- B 站只存搜索返回的元数据（标题、简介、UP、互动数、标签、封面 URL），
  不下载原始视频。
- 灰机 Wiki 还没并进来，下一步可以加一个 `wiki` 源（MediaWiki API）。
