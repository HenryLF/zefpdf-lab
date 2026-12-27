/**
 * How a title level is numbered: a css counter style (any name `counter()`
 * accepts), or `"none"` for no number at all.
 */
export type Numbering =
  | "decimal"
  | "upper-roman"
  | "lower-roman"
  | "upper-alpha"
  | "lower-alpha"
  | "none"
  | (string & {});

export type TitleLevel = 1 | 2 | 3 | 4 | 5 | 6;

/**
 * Custom property overriding the generated marker of every `H<level>` below
 * the element it is set on. Titles.css reads it as the `::before` content and
 * falls back to the default numbering when it is not set.
 */
export function numberingStyle(level: TitleLevel, numbering: Numbering | undefined) {
  if (numbering === undefined) return {};
  const value = numbering == "none" ? "none" : `counter(count-h${level}, ${numbering}) "."`;
  return { [`--title--h${level}--marker`]: value };
}

/** Style of each level when nothing else is set; Titles.css has the same list. */
export const defaultNumbering: Numbering[] = ["upper-roman", "decimal", "upper-alpha", "lower-alpha", "decimal", "decimal"];

/**
 * Custom properties for `<Document numbering nestedNumbering>`.
 *
 * Flat (default): each level given in `styles` shows its own number and a dot
 * (`I.`, `1.`, `a.`); the others keep the css default.
 *
 * Nested: every level shows the numbers of the levels above it and its own,
 * joined by dots, without a final dot (`I`, `I.1`, `I.1.a`). A level set to
 * `"none"` has no marker and is left out of the levels below it.
 */
export function documentNumbering(styles: (Numbering | undefined)[], nested: boolean) {
  if (!nested) {
    return Object.assign({}, ...styles.map((n, i) => numberingStyle((i + 1) as TitleLevel, n)));
  }

  const vars: Record<string, string> = {};
  const chain: string[] = [];
  defaultNumbering.forEach((fallback, i) => {
    const style = styles[i] ?? fallback;
    if (style == "none") {
      vars[`--title--h${i + 1}--marker`] = "none";
      return;
    }
    chain.push(`counter(count-h${i + 1}, ${style})`);
    vars[`--title--h${i + 1}--marker`] = chain.join(' "." ');
  });
  return vars;
}
