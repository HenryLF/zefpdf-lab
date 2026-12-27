import "./Document.css";
import { documentNumbering, type Numbering } from "./numbering";
import { cssString, mergeStyle, type ComponentProps } from "./utils";

export type DocumentProps = ComponentProps<
  "html",
  {
    /** `<title>` of the page, and the pdf's title. Default `"Document"`. */
    title?: string;
    /** Text at the top center of every page. Default: `title`. `false` for none. */
    header?: string | false;
    /** `lang` of the page (hyphenation, quotes). Default `"en"`. */
    lang?: string;
    /**
     * Numbering style of the titles, one per level from `H1`:
     * `["decimal", "decimal", "lower-alpha"]`. `"none"` removes a level's
     * numbers, `undefined` (or a shorter array) keeps the default.
     */
    numbering?: (Numbering | undefined)[];
    /**
     * Each title shows the numbers of the titles it is under, then its own,
     * joined by dots and without a final dot: `I`, `I.1`, `I.1.a`. A level
     * set to `"none"` in `numbering` is left out of the levels below it.
     */
    nestedNumbering?: boolean;
  }
>;

/**
 * Root of every document: renders `<html>`, `<head>` and `<body>`, and imports
 * tailwind. Other props, `className` and `style` go to `<html>`.
 */
export function Document({
  title = "Document",
  header = title,
  lang = "en",
  numbering = [],
  nestedNumbering = false,
  style,
  children,
  ...props
}: DocumentProps) {
  return (
    <html
      lang={lang}
      style={mergeStyle(style, {
        "--document-title": header === false ? undefined : cssString(header),
        ...documentNumbering(numbering, nestedNumbering),
      })}
      {...props}
    >
      <head>
        <meta charset="UTF-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        <title>{title}</title>
      </head>
      <body>{children}</body>
    </html>
  );
}
