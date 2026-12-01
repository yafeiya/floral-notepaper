import type { PluggableList } from "unified";
import rehypeRaw from "rehype-raw";
import rehypeSanitize, { defaultSchema } from "rehype-sanitize";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import remarkBreaks from "remark-breaks";
import remarkBlankLines from "./remarkBlankLines";
import remarkAlerts from "./remarkAlerts";

export const remarkPlugins: PluggableList = [
  [remarkGfm, { singleTilde: false }],
  remarkMath,
  remarkAlerts,
  remarkBreaks,
  remarkBlankLines,
];

const sanitizeSchema = {
  ...defaultSchema,
  protocols: { ...defaultSchema.protocols, href: [...(defaultSchema.protocols?.href ?? []), "file"] },
  tagNames: [...(defaultSchema.tagNames ?? []), "mark", "center", "font", "u", "abbr"],
  attributes: {
    ...defaultSchema.attributes,
    "*": [
      ...(defaultSchema.attributes?.["*"] ?? []),
      "style",
      "className",
      "data-alert-type",
      "dataAlertType",
    ],
    font: ["color", "size", "face"],
    abbr: ["title"],
  },
};

export const htmlPlugins: PluggableList = [rehypeRaw, [rehypeSanitize, sanitizeSchema]];
