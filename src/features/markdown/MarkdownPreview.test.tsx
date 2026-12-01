import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, test, vi } from "vitest";
import { MarkdownPreview } from "./MarkdownPreview";

vi.mock("@tauri-apps/plugin-opener", () => ({
  openUrl: vi.fn(),
}));

describe("MarkdownPreview", () => {
  test("marks rendered Markdown content as selectable", () => {
    const markup = renderToStaticMarkup(<MarkdownPreview content="# 花笺\n\n正文" />);

    expect(markup).toContain("markdown-selectable");
    expect(markup).toContain("<h1");
    expect(markup).toContain("花笺");
    expect(markup).toContain("正文");
  });

  test("renders ==highlight== as a themed mark element", () => {
    const markup = renderToStaticMarkup(<MarkdownPreview content="前 ==重点== 后" />);

    expect(markup).toContain('<mark class="markdown-highlight">重点</mark>');
  });

  test("renders ==highlight== alongside raw <mark> in the HTML pipeline", () => {
    const markup = renderToStaticMarkup(
      <MarkdownPreview content={"==重点== 与 <mark>原生</mark>"} renderHtml />,
    );

    expect(markup).toContain('<mark class="markdown-highlight">重点</mark>');
    expect(markup).toContain("<mark>原生</mark>");
  });

  test("keeps ==highlight== markers literal inside code blocks", () => {
    const markup = renderToStaticMarkup(<MarkdownPreview content={"```text\n==x==\n```"} />);

    expect(markup).not.toContain("markdown-highlight");
    expect(markup).toContain("==x==");
  });

  test("does not strike through a lone tilde between numbers", () => {
    const markup = renderToStaticMarkup(<MarkdownPreview content="0.2~3 μm / 微藻 3~20 μm" />);

    expect(markup).not.toContain("<del");
    expect(markup).toContain("0.2~3 μm");
    expect(markup).toContain("3~20 μm");
  });

  test("still renders double-tilde strikethrough", () => {
    const markup = renderToStaticMarkup(<MarkdownPreview content="~~已完成~~" />);

    expect(markup).toContain("<del");
    expect(markup).toContain("已完成");
  });

  test("keeps code block controls outside the horizontally scrollable pre", () => {
    const markup = renderToStaticMarkup(
      <MarkdownPreview content={"```text\nvery long code line\n```"} />,
    );

    const preCloseIndex = markup.indexOf("</pre>");
    const buttonIndex = markup.indexOf("<button");

    expect(markup).toContain("markdown-code-block");
    expect(markup).toContain("markdown-code-scroll");
    expect(preCloseIndex).toBeGreaterThan(-1);
    expect(buttonIndex).toBeGreaterThan(preCloseIndex);
  });

  test("renders LaTeX display math and GFM tables used by PDF export", () => {
    const content =
      "# 研究笔记\n\n$$\n\\mathcal G = \\left\\{(\\boldsymbol\\mu_i, \\boldsymbol\\Sigma_i)\\right\\}_{i=1}^{N}\n$$\n\n| 方法 | 数值 |\n| --- | ---: |\n| A | 1 |";
    const markup = renderToStaticMarkup(<MarkdownPreview content={content} eagerImages />);

    expect(markup).toContain("katex-display");
    expect(markup).toContain("<table");
    expect(markup).not.toContain("katex-error");
  });

  test("renders file links with their href preserved for navigation", () => {
    // react-markdown 会把 href 中的非 ASCII 字符百分号编码，
    // 预览点击侧再由 classifyMarkdownLink 解码
    const markup = renderToStaticMarkup(
      <MarkdownPreview content="[周报](./周报.md#概述)\n\n[官网](https://example.com)" />,
    );

    expect(markup).toContain('href="./%E5%91%A8%E6%8A%A5.md#%E6%A6%82%E8%BF%B0"');
    expect(markup).toContain('href="https://example.com"');
  });

  test("keeps file url hrefs that react-markdown would blank out by default", () => {
    const content = "[笔记](file:///D:/docs/笔记.md)";
    for (const renderHtml of [false, true]) {
      const markup = renderToStaticMarkup(
        <MarkdownPreview content={content} renderHtml={renderHtml} />,
      );
      expect(markup).toContain('href="file:///D:/docs/%E7%AC%94%E8%AE%B0.md"');
    }
  });

  test("renders single newlines as line breaks", () => {
    const markup = renderToStaticMarkup(<MarkdownPreview content={"first line\nsecond line"} />);

    expect(markup).toContain("<br");
  });

  test("renders single newlines inside lists and blockquotes as line breaks", () => {
    const markup = renderToStaticMarkup(
      <MarkdownPreview content={"- 列表第一行\n  列表第二行\n\n> 引用第一行\n> 引用第二行"} />,
    );

    expect(markup).toContain("<br");
  });

  test("preserves blank lines between paragraphs and inside blockquotes", () => {
    const markup = renderToStaticMarkup(
      <MarkdownPreview content={"first\n\n\nsecond\n\n> 引用第一行\n>\n> 引用第二行"} />,
    );

    expect(markup.match(/<br/g)).toHaveLength(4);
  });

  test("keeps task checkboxes read-only without a toggle callback", () => {
    const markup = renderToStaticMarkup(<MarkdownPreview content={"- [ ] todo\n- [x] done"} />);

    expect(markup).toContain('type="checkbox"');
    expect(markup).toContain("disabled");
  });

  test("enables task checkboxes with a toggle callback", () => {
    const markup = renderToStaticMarkup(
      <MarkdownPreview content={"- [ ] todo\n- [x] done"} onContentChange={vi.fn()} />,
    );

    expect(markup).not.toContain("disabled");
  });

  test.each([false, true])("recognizes Mermaid fences with renderHtml=%s", (renderHtml) => {
    const markup = renderToStaticMarkup(
      <MarkdownPreview content={"```mermaid\ngraph TD\nA --> B\n```"} renderHtml={renderHtml} />,
    );
    expect(markup).toContain("markdown-mermaid");
    expect(markup).toContain("A --&gt; B");
    expect(markup).toContain("复制");
  });

  test.each(["```js\ngraph TD\n```", "```\ngraph TD\n```", "`mermaid`"])(
    "keeps ordinary and inline code unchanged: %s",
    (content) => {
      const markup = renderToStaticMarkup(<MarkdownPreview content={content} />);
      expect(markup).not.toContain("markdown-mermaid");
      expect(markup).toContain("<code");
    },
  );
});
