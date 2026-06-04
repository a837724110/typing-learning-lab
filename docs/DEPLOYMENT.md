# 部署说明

## 静态部署

项目构建后会生成 `dist/` 目录，可以部署到 Nginx、静态文件服务器、对象存储或 GitHub Pages。

```powershell
npm run build
```

## 当前线上环境

当前站点部署在：

```text
https://study.xiaoxuan369.top/
```

服务器静态目录：

```text
/var/www/typing-learning-lab
```

Nginx 入口：

```text
study.xiaoxuan369.top
```

该站点不需要单独开放新端口，直接走 Nginx 的 80 / 443。

## 覆盖部署流程

1. 本地构建。
2. 打包 `dist/`。
3. 上传到服务器。
4. 备份旧目录。
5. 覆盖 `/var/www/typing-learning-lab`。
6. 执行 `nginx -t`。
7. reload Nginx。

## 验证项

- 首页返回 200。
- `assets/*.css` 和 `assets/*.js` 返回 200。
- `/data/vocab/manifest.json` 返回词汇统计。
- `/data/poetry/chunk-0001.json` 返回古诗分片。
