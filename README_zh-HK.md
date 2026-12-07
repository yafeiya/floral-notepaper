[简体中文](README.md) | **繁體中文** | [English](README_en-US.md)

<img src="src-tauri/icons/icon.png" width="80" alt="">

# 花箋 Floral Notepaper · yafeiya 維護版

花箋是基於 Tauri 2、React 及 Rust 的本機 Markdown 筆記工具。原項目由 Achilng 發起，本倉庫由 yafeiya 維護，整合了社群貢獻的功能。 [上游項目](https://github.com/Achilng/floral-notepaper)

**[下載 Windows x64 安裝程式 · 1.2.0-r4](https://github.com/yafeiya/floral-notepaper/releases/download/yafeiya-1.2.0-r4/floral-notepaper-1.2.0-r4-x64-setup.exe)** · [發行說明](https://github.com/yafeiya/floral-notepaper/releases/tag/yafeiya-1.2.0-r4) · [全部發行版](https://github.com/yafeiya/floral-notepaper/releases)

## 以分欄模式預覽含圖的 Markdown

如果 `報告.md` 和 `figures` 資料夾位於同一目錄，直接開啟或匯入 `報告.md`，即可在內文引用圖片。

```markdown
![圖2-1 穩態球諧降階與分頁策略](figures/b1_compare_DSC08012.png)
```

1. 如果筆記已經匯入，或圖片後來移到其他位置，開啟筆記，點選頂部「圖片資料夾」，選取實際存放 PNG 的資料夾。原有連結可以繼續使用。
2. 切換到「分欄」，在設定中開啟「分欄同步捲動」。捲動其中一側，另一側會跟隨至對應的原始碼段落。
3. 圖片下方會顯示「圖2-1 穩態球諧降階與分頁策略」。將滑鼠移到圖片上並拖動滑桿調整寬度，也可按 Tab 聚焦滑桿，再用方向鍵微調。Windows PDF 匯出會沿用該寬度及圖說。

## 與官方主分支的差異

對照官方主分支 [`8b624e0`](https://github.com/Achilng/floral-notepaper/commit/8b624e0b1dc38ea66d0fcea83fd4e3117d63d8c3) 及本維護分支。表中的 PR 指向相應社群貢獻。 [完整程式碼差異](https://github.com/yafeiya/floral-notepaper/compare/8b624e0b1dc38ea66d0fcea83fd4e3117d63d8c3...main)

| 功能 | 使用方式 |
| --- | --- |
| 側欄置頂及排序 | 右鍵「置頂」會將筆記放入分類下方的「已置頂」區。新建筆記依建立時間由新至舊顯示於置頂區下方。編輯舊筆記會保留位置。長按可調整同組次序，右鍵「取消置頂」可將筆記放回原分類或一般清單。 |
| 全文搜尋 | 搜尋框可搜尋筆記內文，並在結果摘要標示命中詞。在目前筆記點「下一個」或按 Enter 可逐處定位，末尾回到第一處。  |
| PDF 匯出與書籤 | 右鍵匯出 PDF。Windows 使用 WebView2 列印 Markdown 預覽，支援公式、圖片及 Mermaid 圖，依標題層級產生 PDF 閱讀器側欄書籤。可設定紙張、字型和字級。 [#341](https://github.com/Achilng/floral-notepaper/pull/341) |
| Word 匯出與 Mermaid | 右鍵匯出 DOCX，保留標題、清單、表格及連結，將圖片及圖表嵌入文件。公式與原始 HTML 在 Word 中以原始碼呈現。預覽可繪製 Mermaid 程式碼區塊。 [#415](https://github.com/Achilng/floral-notepaper/pull/415) |
| 文件大綱 | 在編輯、分欄和預覽模式按標題跳轉。大綱標示目前章節，支援摺疊、調整寬度及跨檢視記憶位置。 [#430](https://github.com/Achilng/floral-notepaper/pull/430) [#415](https://github.com/Achilng/floral-notepaper/pull/415) |
| Markdown 排版與標記 | 預覽保留換行及段落之間的空行。支援 `==標記==` 及工具列標記，數字範圍如 `3~5` 保留單波浪號。 [#385](https://github.com/Achilng/floral-notepaper/pull/385) [#408](https://github.com/Achilng/floral-notepaper/pull/408) [#349](https://github.com/Achilng/floral-notepaper/pull/349) |
| 分欄同步與配圖 | 雙向捲動依 Markdown 原始碼位置對齊。圖片下方顯示方括號中的圖說，使用圖片上的滑桿可調整該圖佔欄寬的比例（10%–100%）。設定按文件和圖片儲存在本機，Windows PDF 沿用圖說和寬度。 |
| 每篇筆記的圖片資料夾 | 匯入或直接開啟 Markdown 時，`figures/a.png` 預設指向原文件旁的圖片。在文件上方選「圖片資料夾」可指定實際的 `figures` 資料夾或還原預設。預覽、Windows PDF 及 DOCX 共用設定。自訂路徑儲存在本機。 |
| 本機連結 | 點擊預覽中的連結可開啟本機 Markdown 或文字檔，也可按標題跳轉至庫內筆記。切換前會儲存目前編輯。 [#417](https://github.com/Achilng/floral-notepaper/pull/417) |
| 字級快捷鍵 | 可用 Ctrl 或 Command 配合加減鍵調整字級，主編輯器與小窗、磁貼分別儲存設定。 [#326](https://github.com/Achilng/floral-notepaper/pull/326) |
| 桌面磁貼和小窗 | 支援顯示 Markdown 圖片、切換視窗層級（置頂、預設、置底），並可設定磁貼開機恢復及記憶位置。 [#387](https://github.com/Achilng/floral-notepaper/pull/387) [#423](https://github.com/Achilng/floral-notepaper/pull/423) |

## 安裝及更新

下載附件中以 `x64-setup.exe` 結尾的安裝程式。程式內版本號為 `1.2.0`。內建更新器預設查詢上游，後續維護版請從本倉庫的 Releases 下載。 [Releases](https://github.com/yafeiya/floral-notepaper/releases)

## 功能特點

- **Markdown 編輯與預覽** — 支援 GitHub Flavored Markdown 語法，可即時切換編輯及預覽模式

  ![主視窗截圖](Docs/images/主窗口截图.png)

- **快速便箋** — 透過系統匣或全域快速鍵（預設 `Ctrl+Space`）隨時喚出便箋視窗

  ![小視窗多開示例](Docs/images/小窗多开示例.gif)

- **磁貼模式** — 將筆記固定於桌面某處，以便快速查閱及複製

  ![磁貼示例](Docs/images/AI绘画截图.png)

- **匯入匯出** — 支援 `.md` 檔案的匯入及匯出，右鍵筆記可匯出 `.docx`；保留標題、清單、表格、連結與程式碼，圖片及 Mermaid 圖表以圖片嵌入，公式和原始 HTML 暫以原始碼保留

## 應用場景

- 用作隨時可見的剪貼簿，快速暫存及複製文字
- 遊戲、觀看影片時隨手記錄
- 臨時記錄思路或靈感
- 桌面待辦清單

## 從原始碼構建

[構建指南](Docs/CONTRIBUTING_zh-HK.md)

## 來源及授權

原作及上游貢獻者保留署名，原項目採用 MIT 授權。 [上游貢獻者](https://github.com/Achilng/floral-notepaper/graphs/contributors) · [MIT](LICENSE)
