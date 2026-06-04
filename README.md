# Study Type Lab

一个面向打字、英语词汇和古诗文练习的浏览器学习项目。项目基于 Vue 3 + Vite，当前包含游戏模式和学习模式两条主线。

## 功能

- 游戏模式
  - 自由打字：按键触发钢琴音和漂浮字符。
  - 打字舰队：字母小船横向移动，按下对应字母后发射火箭击中目标。
- 学习模式
  - 词汇练习：支持中译英、英译中、顺序、随机、本地词汇和线上词汇。
  - 古诗文练习：支持给上句写下句、给下句写上句、拼音辅助、难度切换、提示和跳过。
- 主题
  - 赛博朋克主题。
  - 卡通主题。
  - 鼠标样式、颜色、控件状态会随主题切换。

## 技术栈

- Vue 3
- Vite
- Canvas
- Web Audio API
- pinyin-pro
- OpenCC
- cc-cedict
- chinese-poetry

## 本地启动

```powershell
npm install
npm run dev
```

默认开发地址：

```text
http://127.0.0.1:5179/
```

如果本地已有服务占用端口，也可以用 Vite 自动切到其他端口。

## 构建

```powershell
npm run build
```

产物输出到：

```text
dist/
```

## 数据生成

当前项目已包含生成后的静态数据，位于：

```text
public/data/
```

如需重新生成开放数据：

```powershell
npm run build:data
```

数据来源和处理规则见：

```text
docs/DATA_SOURCES.md
```

## 部署

项目是静态站点，构建后可以部署到任意静态服务器、Nginx、对象存储或 GitHub Pages。

当前线上部署记录见：

```text
docs/DEPLOYMENT.md
```

## 维护文档

- `CHANGELOG.md`：版本和迭代记录。
- `ROADMAP.md`：后续规划。
- `docs/DATA_SOURCES.md`：词汇和古诗数据来源。
- `docs/DEPLOYMENT.md`：部署说明。
- `进度同步.md`：本地开发过程同步记录。
