import { toChildArray } from "preact";
import "./Inputs.css";
import { LI, UL, type ListProps } from "./List";
import { cx, mergeStyle, size, type ComponentProps, type Size } from "./utils";

export type DotLineProps = ComponentProps<
  "span",
  {
    /** Number of lines. Default 1. */
    count?: number;
    /** Height of each line. Default 6mm. */
    lineHeight?: Size;
    /** Inline, filling the rest of the current text line, then breaking it. */
    inline?: boolean;
    /** Inline, with this width. Ignored with `inline`. */
    width?: Size;
    /** Default `"dotted"`; `"none"` keeps the space without drawing the line. */
    lineStyle?: "dashed" | "dotted" | "none";
  }
>;

/**
 * Lines to write on. Without `inline` or `width` each line is a block as wide
 * as its container. Other props go to every line's `<span>`.
 */
export function DotLine({ count = 1, lineHeight, inline, width, lineStyle, className, style, ...props }: DotLineProps) {
  const mode = inline ? "fill" : width != null ? "fixed" : "block";
  return (
    <>
      {Array.from({ length: count }, () => (
        <>
          <span
            className={cx("dotline", `dotline--${mode}`, className)}
            style={mergeStyle(style, {
              "--dotline--lineheight": size(lineHeight),
              "--dotline--linestyle": lineStyle,
              width: mode === "fixed" ? width : undefined,
            })}
            {...props}
          >
            <span className="dotline--dots" />
          </span>
          {mode === "fill" && <br />}
        </>
      ))}
    </>
  );
}

export type OptionsProps = ListProps & {
  /** Number of columns. Default: one per option. */
  columns?: number;
};

/**
 * Checkbox choices: each child is one option. Takes the props of `UL`
 * (`marker` defaults to `"▢"`, `indent` to 0).
 */
export function Options({ columns, children, style, className, ...props }: OptionsProps) {
  const options = toChildArray(children);
  return (
    <UL
      indent={0}
      marker="▢"
      className={cx("options", className)}
      style={mergeStyle(style, { columnCount: columns ?? options.length })}
      {...props}
    >
      {options.map((option) => (
        <LI>{option}</LI>
      ))}
    </UL>
  );
}
