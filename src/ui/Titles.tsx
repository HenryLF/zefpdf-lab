import "./Titles.css";
import { numberingStyle, type Numbering, type TitleLevel } from "./numbering";
import { cx, mergeStyle, rejectRenamed, size, type ComponentProps, type Size } from "./utils";

export type { Numbering } from "./numbering";

export type TitleProps = ComponentProps<
  "h1",
  {
    /** Number of this title; the following titles of the level count on from it. Default: previous + 1. */
    number?: number;
    /** Text shown instead of the generated number (e.g. `"§"`, `""` for none). The title still counts. */
    marker?: string;
    /**
     * Counter style of this title's number: `"decimal"`, `"upper-roman"`,
     * `"lower-alpha"`... or `"none"`. Default: the level's style, set by
     * `<Document numbering>` or else I. 1. A. a. 1. 1.
     */
    numbering?: Numbering;
    /** Indent of the title's first line. Default 0. */
    indent?: Size;
    /** Space between the marker and the text. Default 5px. */
    markerSpacing?: Size;
    /** Space above and below. Default 15px. */
    margin?: Size;
    /** Space between this title and a title directly after or before it, instead of `margin`. Default 0. */
    subsequentSpacing?: Size;
  }
>;

function makeTitle(level: TitleLevel) {
  const Tag = `h${level}` as "h1";
  const lower = [2, 3, 4, 5, 6].filter((l) => l > level).map((l) => `count-h${l} 0`);
  return function Title({
    number,
    marker,
    numbering,
    indent,
    markerSpacing,
    margin,
    subsequentSpacing,
    className,
    style,
    ...props
  }: TitleProps) {
    rejectRenamed(`H${level}`, props, "count", "number");
    return (
      <Tag
        data-marker={marker}
        className={cx("htitle", `title--h${level}`, className)}
        style={mergeStyle(style, {
          // Replaces the css rule of the level, so it restarts the lower levels too.
          counterSet: number != null ? [`count-h${level} ${number}`, ...lower].join(" ") : undefined,
          counterIncrement: number != null ? "none" : undefined,
          ...numberingStyle(level, numbering),
          [`--title--h${level}--indent`]: size(indent),
          "--title--marker-spacing": size(markerSpacing),
          "--title--margin": size(margin),
          "--title--subsequent-margin": size(subsequentSpacing),
        })}
        {...props}
      />
    );
  };
}

/** Numbered titles, one component per level. Numbering restarts below each title of a higher level. */
export const H1 = makeTitle(1);
export const H2 = makeTitle(2);
export const H3 = makeTitle(3);
export const H4 = makeTitle(4);
export const H5 = makeTitle(5);
export const H6 = makeTitle(6);
