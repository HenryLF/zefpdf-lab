import { cx, mergeStyle, type ComponentProps, type Size } from "./utils";

export type FlexProps = ComponentProps<
  "div",
  {
    /** `flex-direction`. Default `"row"`. */
    dir?: "row" | "row-reverse" | "column" | "column-reverse";
    /** Space between the children. */
    gap?: Size;
    /** `align-items`: placement across the direction. */
    align?: "normal" | "stretch" | "center" | "start" | "end" | "flex-start" | "flex-end";
    /** `justify-content`: placement along the direction. */
    justify?: "center" | "start" | "end" | "space-between" | "space-around" | "space-evenly";
    /** Let children wrap onto several lines; `"reverse"` stacks the lines the other way. Default `false`. */
    wrap?: boolean | "reverse";
    /** `inline-flex`: the box flows in the text instead of taking the full width. */
    inline?: boolean;
  }
>;

/** A flex container. */
export function Flex({ dir, gap, align, justify, wrap = false, inline, style, className, ...props }: FlexProps) {
  // A <div> inside a <p> ends the paragraph, so an inline box is a <span>.
  const Tag = (inline ? "span" : "div") as "div";
  return (
    <Tag
      className={cx("flexbox", className)}
      style={mergeStyle(style, {
        display: inline ? "inline-flex" : "flex",
        gap,
        flexDirection: dir,
        justifyContent: justify,
        alignItems: align,
        flexWrap: wrap === true ? "wrap" : wrap === "reverse" ? "wrap-reverse" : "nowrap",
      })}
      {...props}
    />
  );
}
