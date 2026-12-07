[简体中文](README.md) | [繁體中文](README_zh-HK.md) | **English**

<img src="src-tauri/icons/icon.png" width="80" alt="">

# Floral Notepaper · yafeiya edition

Floral Notepaper is a local Markdown notebook built with Tauri 2, React and Rust. Achilng started the original project. This fork is maintained by yafeiya and integrates contributions from the upstream community. [Upstream project](https://github.com/Achilng/floral-notepaper)

**[Download the Windows x64 installer · 1.2.0-r4](https://github.com/yafeiya/floral-notepaper/releases/download/yafeiya-1.2.0-r4/floral-notepaper-1.2.0-r4-x64-setup.exe)** · [Release notes](https://github.com/yafeiya/floral-notepaper/releases/tag/yafeiya-1.2.0-r4) · [All releases](https://github.com/yafeiya/floral-notepaper/releases)

## Preview a Markdown document with figures in Split view

Place `report.md` next to the `figures` folder, then open or import the document. Reference the image with a relative path.

```markdown
![Figure 2-1. Steady-state spherical harmonic reduction and paging strategy](figures/b1_compare_DSC08012.png)
```

1. If the note was imported earlier or its images have moved, open the note, click **Image folder** above the editor and select the folder containing the PNG. The original link still works.
2. Switch to **Split** and enable **Split view scroll sync** in Settings. Scroll either pane to bring the corresponding Markdown passage into view in the other.
3. The bracketed description appears below the image as its caption. Hover over the image and drag the slider to resize it, or focus the slider with Tab and use the arrow keys. Windows PDF export uses the selected width and caption.

## Changes from upstream main

This table compares upstream [`8b624e0`](https://github.com/Achilng/floral-notepaper/commit/8b624e0b1dc38ea66d0fcea83fd4e3117d63d8c3) with this fork. PR links credit the corresponding community contributions. [Full diff](https://github.com/yafeiya/floral-notepaper/compare/8b624e0b1dc38ea66d0fcea83fd4e3117d63d8c3...main)

| Feature | How it works |
| --- | --- |
| Sidebar pins and ordering | **Pin** places a note in the dedicated **Pinned** section below the folders. New notes appear immediately below it, newest first by creation time. Editing an older note keeps its position. Hold to reorder within a group, or choose **Unpin** to return the note to its folder or the ordinary list. |
| Full-text search | Search note bodies and see matches in result snippets. In the active note, click **Next** or press Enter to visit each occurrence and wrap back to the first.  |
| PDF export and bookmarks | Export a PDF from the note menu. On Windows, WebView2 prints the rendered preview, including math, images and Mermaid diagrams. Headings become nested PDF bookmarks. Paper size, font and font size are configurable. [#341](https://github.com/Achilng/floral-notepaper/pull/341) |
| Word export and Mermaid | Export DOCX with headings, lists, tables, links and embedded images and diagrams. Math and raw HTML are exported as source text. Mermaid fences render in the preview. [#415](https://github.com/Achilng/floral-notepaper/pull/415) |
| Document outline | Navigate by heading in edit, split and preview modes. The outline marks the current section, supports collapsing and resizing, and remembers position across views. [#430](https://github.com/Achilng/floral-notepaper/pull/430) [#415](https://github.com/Achilng/floral-notepaper/pull/415) |
| Markdown formatting | Preserve line breaks and blank lines. Highlight text with `==text==` or the toolbar. Numeric ranges such as `3~5` keep their single tilde. [#385](https://github.com/Achilng/floral-notepaper/pull/385) [#408](https://github.com/Achilng/floral-notepaper/pull/408) [#349](https://github.com/Achilng/floral-notepaper/pull/349) |
| Split scrolling and figures | Both panes align to Markdown source positions. Image descriptions appear as captions. Hover over an image or tab to its slider to set its width to 10–100% of the column. Widths are saved per document and image on this device and also apply to Windows PDF export. |
| Per-document image folder | Imported and directly opened Markdown resolve `figures/a.png` alongside the original document. Use **Image folder** above the editor to select the actual `figures` directory or restore the default. Preview, Windows PDF and DOCX share the setting, which is saved on this device. |
| Local links | Follow links to local Markdown or text files and to notes by title. Edits are saved before switching. [#417](https://github.com/Achilng/floral-notepaper/pull/417) |
| Font shortcuts | Use Ctrl or Command with plus or minus to zoom text. The main editor and the pad/tile surface have separate settings. [#326](https://github.com/Achilng/floral-notepaper/pull/326) |
| Tiles and pads | Display Markdown images in tiles, switch window layers (above, normal or below), and restore selected tiles and their positions at startup. [#387](https://github.com/Achilng/floral-notepaper/pull/387) [#423](https://github.com/Achilng/floral-notepaper/pull/423) |

## Installation and updates

Download the asset ending in `x64-setup.exe`. The application reports version `1.2.0`. Its built-in updater checks upstream by default. Download updates to this edition from this fork’s Releases page. [Releases](https://github.com/yafeiya/floral-notepaper/releases)

## Features

- **Markdown Editing & Preview** — Full GitHub Flavored Markdown support with seamless toggling between edit and preview modes

  ![Main window screenshot](Docs/images/主窗口截图.png)

- **Quick Note** — Summon a note window instantly from the system tray or via a global hotkey (default: `Ctrl+Space`)

  ![Multi-window example](Docs/images/小窗多开示例.gif)

- **Pin Mode** — Pin a note to a fixed spot on your desktop for quick reference and easy copying

  ![Pin mode example](Docs/images/AI绘画截图.png)

- **Import & Export** — Import and export `.md` files; right-click a note to export `.docx` with headings, lists, tables, links, and code. Images and Mermaid diagrams are embedded as images; equations and raw HTML currently retain their source text

## Use Cases

- Use it as an always-visible clipboard to stash and copy text on the fly
- Jot things down while gaming or watching videos
- Capture a quick thought or burst of inspiration
- Keep a to-do list right on your desktop

## Build from source

[Build guide](Docs/CONTRIBUTING_en-US.md)

## Credits and license

The original project and its contributors retain their attribution under the MIT license. [Upstream contributors](https://github.com/Achilng/floral-notepaper/graphs/contributors) · [MIT](LICENSE)
