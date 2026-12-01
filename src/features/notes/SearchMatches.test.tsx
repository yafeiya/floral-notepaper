import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { literalHits, highlightText } from "./SearchMatches";

describe("literal search matches", () => {
  it("keeps UTF-16 selection offsets and treats punctuation literally", () => {
    expect(literalHits("🌸A+B / a+b", "a+b")).toEqual([
      { start: 2, end: 5 },
      { start: 8, end: 11 },
    ]);
    expect(literalHits("A+B", "")).toEqual([]);
  });
  it("marks every hit in the snippet without interpreting note content as HTML", () => {
    const html = renderToStaticMarkup(<>{highlightText("<b>实测</b>和实测", "实测")}</>);
    expect(html.match(/<mark /g)).toHaveLength(2);
    expect(html).toContain("&lt;b&gt;");
  });
});
