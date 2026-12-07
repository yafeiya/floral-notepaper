**简体中文** | [繁體中文](README_zh-HK.md) | [English](README_en-US.md)

<img src="src-tauri/icons/icon.png" width="80" alt="">

# 花笺 Floral Notepaper · yafeiya 维护版

花笺是一款基于 Tauri 2、React 和 Rust 的本地 Markdown 笔记工具。原项目由 Achilng 发起，本仓库由 yafeiya 维护，整合了社区贡献的功能。 [上游项目](https://github.com/Achilng/floral-notepaper)

**[下载 Windows x64 安装程序 · 1.2.0-r4](https://github.com/yafeiya/floral-notepaper/releases/download/yafeiya-1.2.0-r4/floral-notepaper-1.2.0-r4-x64-setup.exe)** · [发行说明](https://github.com/yafeiya/floral-notepaper/releases/tag/yafeiya-1.2.0-r4) · [全部发行版](https://github.com/yafeiya/floral-notepaper/releases)

## 在分栏中预览带图的 Markdown

如果 `报告.md` 与 `figures` 文件夹放在同一目录，可以直接打开或导入 `报告.md`，并在正文中这样引用图片。

```markdown
![图2-1 稳态球谐降阶与分页策略](figures/b1_compare_DSC08012.png)
```

1. 如果这篇笔记已经导入，或图片后来换了位置，打开笔记，点击顶部「图片文件夹」，选中实际存放 PNG 的文件夹。原有链接可以继续使用。
2. 切换到「分栏」，在设置中开启「分栏同步滚动」。滚动任一侧，另一侧会跟随到相应的源码段落。
3. 图片下方会显示“图2-1 稳态球谐降阶与分页策略”。将鼠标移到图片上，拖动滑块调整宽度，也可用 Tab 聚焦滑块后按方向键微调。Windows PDF 导出会使用该宽度和图注。

## 相对官方主分支的变化

对照官方主分支 [`8b624e0`](https://github.com/Achilng/floral-notepaper/commit/8b624e0b1dc38ea66d0fcea83fd4e3117d63d8c3) 和本维护分支。表中的 PR 指向相应社区贡献。 [完整代码差异](https://github.com/yafeiya/floral-notepaper/compare/8b624e0b1dc38ea66d0fcea83fd4e3117d63d8c3...main)

| 功能 | 使用方式 |
| --- | --- |
| 侧栏置顶与排序 | 右键「置顶」后，笔记进入分类下方的「已置顶」区域。新建笔记按创建时间倒序出现在置顶区下方，编辑旧笔记不会将它提前。长按可调整同组顺序，右键「取消置顶」可将笔记放回原分类或普通列表。 |
| 全文搜索 | 搜索框可查找笔记正文，在结果摘要中标出命中词。在当前笔记中点「下一个」或按 Enter 可逐处定位，末尾回到第一处。  |
| PDF 导出与书签 | 右键导出 PDF。Windows 使用 WebView2 打印 Markdown 预览，支持公式、图片和 Mermaid 图，按标题层级生成 PDF 阅读器侧栏书签。可设置纸张、字体和字号。 [#341](https://github.com/Achilng/floral-notepaper/pull/341) |
| Word 导出和 Mermaid | 右键导出 DOCX，保留标题、列表、表格和链接，将图片和图表嵌入文档。公式与原始 HTML 在 Word 中以源码呈现。预览可渲染 Mermaid 代码块。 [#415](https://github.com/Achilng/floral-notepaper/pull/415) |
| 文档大纲 | 在编辑、分栏和预览模式按标题跳转。大纲标出当前章节，支持折叠、调宽和跨视图位置记忆。 [#430](https://github.com/Achilng/floral-notepaper/pull/430) [#415](https://github.com/Achilng/floral-notepaper/pull/415) |
| Markdown 排版与高亮 | 预览保留换行和段间空行。支持 `==高亮==` 及工具栏标记，数字范围如 `3~5` 保留单波浪号。 [#385](https://github.com/Achilng/floral-notepaper/pull/385) [#408](https://github.com/Achilng/floral-notepaper/pull/408) [#349](https://github.com/Achilng/floral-notepaper/pull/349) |
| 分栏同步与配图 | 双向滚动按 Markdown 源码位置对齐。图片下方显示方括号中的图注，悬停或用 Tab 聚焦图片滑块，可单独调整该图占栏宽的比例（10%–100%）。设置按文档和图片保存在本机，Windows PDF 沿用图注和宽度。 |
| 每篇笔记的图片文件夹 | 导入或直接打开 Markdown 时，`figures/a.png` 默认指向原文档旁的图片。在文档上方点「图片文件夹」，可为该文档选中实际的 `figures` 文件夹或恢复默认。预览、Windows PDF 和 DOCX 共用设置。自定义目录保存在本机。 |
| 本地链接 | 点击预览中的链接可打开本地 Markdown 或文本文件，也可按标题跳转到库内笔记。切换前会保存当前编辑。 [#417](https://github.com/Achilng/floral-notepaper/pull/417) |
| 字号快捷键 | 可用 Ctrl 或 Command 配合加减键调整字号，主编辑器与小窗、磁贴分别保存设置。 [#326](https://github.com/Achilng/floral-notepaper/pull/326) |
| 桌面磁贴和小窗 | 支持显示 Markdown 图片、切换窗口层级（置顶、默认、沉底），并可设置磁贴开机恢复与位置记忆。 [#387](https://github.com/Achilng/floral-notepaper/pull/387) [#423](https://github.com/Achilng/floral-notepaper/pull/423) |

## 安装与更新

下载附件中以 `x64-setup.exe` 结尾的安装程序。程序内版本号为 `1.2.0`。应用内更新器默认查询上游，后续维护版请从本仓库的 Releases 下载。 [Releases](https://github.com/yafeiya/floral-notepaper/releases)

## 功能特点

- **Markdown 编辑与预览** — 支持 GitHub Flavored Markdown 语法，实时切换编辑和预览模式

  支持在 `mermaid` 代码块中绘制流程图、时序图等图表，详见 [Mermaid 使用示例](Docs/Mermaid.md)。

  ![主窗口截图](Docs/images/主窗口截图.png)

- **快捷便签** — 通过托盘或全局快捷键（默认 `Ctrl+Space`）随时唤出便签窗口

  ![小窗多开示例](Docs/images/小窗多开示例.gif)

- **磁贴模式** — 将笔记固定在桌面某处，以便快速查阅和复制

  ![磁贴示例](Docs/images/AI绘画截图.png)

- **导入导出** — 支持 `.md` 文件的导入和导出，右键笔记可导出 `.docx`；保留标题、列表、表格、链接与代码，图片及 Mermaid 图表以图片嵌入，公式和原始 HTML 暂以源码保留

## 应用场景

- 当作随时可见的剪贴板，快速暂存和复制文本
- 游戏、看视频时随手记点东西
- 临时记录思路或灵感
- 桌面待办清单

## 从源码构建

[构建指南](CONTRIBUTING.md)

## 来源与许可

原作及上游贡献者保留署名，原项目采用 MIT 许可证。 [上游贡献者](https://github.com/Achilng/floral-notepaper/graphs/contributors) · [MIT](LICENSE)
