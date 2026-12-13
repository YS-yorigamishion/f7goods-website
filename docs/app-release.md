# App 版本发布流程（战术终端 / f7goods）

## 接口

```text
GET https://f7goods.com/app/version
```

公开接口，不加鉴权，不做 302 跳转。返回示例：

```json
{
  "versionName": "3.0.1",
  "versionCode": 2,
  "channel": "stable",
  "url": "https://f7goods.com/app/f7goods-3.0.1.apk",
  "size": 33293269,
  "publishedAt": "2026-12-13T18:51:00+08:00",
  "minSdk": 24,
  "notes": ["更新说明一", "更新说明二"]
}
```

## 发布前校验 APK

```bash
aapt2 dump badging public/app/f7goods-<版本>.apk | head -3
```

必须确认：

- `package: name='com.f7goods.app'`
- `versionCode` 与 `data/app-version.json` 一致
- `versionName` 与 `data/app-version.json` 一致
- `versionName` 不带 `v` 前缀
- APK 文件名与 `versionName` 一致

## 后台发布（推荐）

登录管理后台，进入：

```text
站点 → App 发布
```

该页面仅总管理账号可用，支持：

- 查看当前线上版本
- 上传 APK
- 填写 versionName、versionCode、minSdk、发布时间、更新说明
- 自动保存为 `public/app/f7goods-<版本>.apk`
- 自动更新 `data/app-version.json`
- 查看已上传 APK 并下载
- 同版本重传时自动备份旧文件到 `backups/app/`

上传前请先确认 APK 的 `versionName`/`versionCode` 与后台填写值一致。

反向代理需要允许 APK 大小。当前 nginx 配置为：

```nginx
client_max_body_size 100M;
```

如果换成新的 nginx/CDN，至少保留 100M，否则 32MB 左右的 APK 会被代理直接返回 HTML 413 错误。

## 命令行发布

```bash
# 1. 放入 APK（保留最近 2-3 个版本）
cp f7goods-<版本>.apk public/app/

# 2. 修改 data/app-version.json
#    versionName  ← 必须递增
#    versionCode  ← 必须递增，不能回退
#    url          ← 指向新 APK
#    size         ← APK 实际字节数
#    publishedAt  ← ISO 8601 时间
#    notes        ← App 弹窗显示

# 3. 同步到线上
scp public/app/f7goods-<版本>.apk root@114.55.88.234:/opt/f7goods-website/public/app/
scp data/app-version.json root@114.55.88.234:/opt/f7goods-website/data/
```

接口每次请求读取 JSON，更新数据文件后不需要重启服务。

如果修改了 `server.js` 路由，才需要：

```bash
git pull --ff-only
pm2 restart f7goods
```

## 验证

```bash
curl -s https://f7goods.com/app/version | jq
curl -sI https://f7goods.com/app/f7goods-<版本>.apk | head -5
```

期望：

- JSON 中 `versionName` 非空
- APK 返回 `200`
- `Content-Type` 为 `application/vnd.android.package-archive` 或 `application/octet-stream`
- 不使用 302 跳转
- 接口失败时不能返回空 `versionName`，App 会静默跳过更新

## 路径约定

- 接口：`/app/version`
- APK：`/app/f7goods-<版本>.apk`
- 数据：`data/app-version.json`
- 静态目录：`public/app/`

当前没有其他 `/app` 页面路由冲突；如果以后新增，需要同步修改 App 端 `UpdateChecker.SITE_API`。
