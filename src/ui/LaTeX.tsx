import { renderToString } from "katex";
import "katex/contrib/mhchem";
import "katex/dist/katex.min.css";
import { toChildArray } from "preact";
import "./LaTeX.css";
import { cx, type ComponentProps } from "./utils";

export type LaTeXProps = ComponentProps<
  "span",
  {
    /** The formula, instead of children. */
    tex?: string;
    /** KaTeX display mode: the formula on its own line, centered, in display style. */
    displayMode?: boolean;
    /**
     * Leave numbers as written. By default they are typeset the French way:
     * `1234.5` -> `1 234,5`, and a space before a letter is kept as a space.
     */
    noFormatNumber?: boolean;
    /** The formula is chemistry: wraps it in mhchem's `\ce{...}` (numbers are then left as written). */
    chemical?: boolean;
  }
>;

function formatNumber(s: string) {
  return s
    .replaceAll(/(\d+)(?:\.(\d+))?/g, (_, int: string, dec?: string) => {
      const intPart = int.replace(/\B(?=(\d{3})+(?!\d))/g, "\\,");
      if (!dec) return intPart;
      return intPart + "{,}" + dec.replace(/(\d{3})(?=\d)/g, "$1\\,");
    })
    .replaceAll(/\s(?=[a-zA-Z])/g, "\\:");
}

/**
 * A formula rendered by KaTeX at build time: `<LaTeX>{"\\frac{a}{b}"}</LaTeX>`
 * or `<LaTeX tex="\\frac{a}{b}" />`. The root is a `<span>`, so it can sit
 * inside a paragraph.
 */
export function LaTeX({ tex = "", displayMode, children, chemical, className, noFormatNumber, ...props }: LaTeXProps) {
  const parts = toChildArray(children);
  let texString = parts.length > 0 ? parts.join("") : tex;

  if (chemical) texString = `\\ce{${texString}}`;
  else if (!noFormatNumber) texString = formatNumber(texString);
  return (
    <span
      className={cx("latex", className)}
      dangerouslySetInnerHTML={{
        __html: renderToString(texString, { displayMode }),
      }}
      {...props}
    />
  );
}
