import { createContext } from "preact";
import "./List.css";
import { cx, mergeStyle, rejectRenamed, size, type ComponentProps, type Size } from "./utils";

/** Marker of a list item: fixed text, or a function of the item's number. */
export type ListMarker = string | ((n: number) => string);

export type ListProps = ComponentProps<
  "div",
  {
    /** Marker of the items. Default: `"•"` in `UL`, `(n) => n + "."` in `OL`. */
    marker?: ListMarker;
    /** Indent of each item's first line. Default 5mm. */
    indent?: Size;
    /** Space between the marker and the text. Default 5px. */
    markerSpacing?: Size;
    /** Class added to every `LI` of this list (not to the items of a nested list). */
    itemClass?: string;
  }
>;

export type OLProps = ListProps & {
  /** Number of the first item. Default 1. */
  start?: number;
};

export type LIProps = ComponentProps<
  "div",
  {
    /** Number of this item; the following items count on from it. Default: previous + 1. */
    number?: number;
    /** Marker of this item only. */
    marker?: ListMarker;
    /** Indent of this item only. */
    indent?: Size;
    /** Marker spacing of this item only. */
    markerSpacing?: Size;
  }
>;

type ListContextType = {
  /** number of the last item rendered */
  counter: { value: number };
  marker: ListMarker;
  itemClass?: string;
};

export const ListContext = createContext<ListContextType | null>(null);

function List({
  kind,
  marker,
  first,
  indent,
  markerSpacing,
  itemClass,
  style,
  className,
  children,
  ...props
}: ListProps & { kind: "ol" | "ul"; marker: ListMarker; first: number }) {
  return (
    <div
      className={cx(`list--${kind}`, className)}
      style={mergeStyle(style, {
        "--list--indent": size(indent),
        "--list--marker-spacing": size(markerSpacing),
      })}
      {...props}
    >
      <ListContext.Provider value={{ counter: { value: first - 1 }, marker, itemClass }}>
        {children}
      </ListContext.Provider>
    </div>
  );
}

/** Numbered list of `LI`. */
export function OL({ marker = (n) => `${n}.`, start = 1, ...props }: OLProps) {
  rejectRenamed("OL", props, "count", "start (the number of the first item: count + 1)");
  return <List kind="ol" marker={marker} first={start} {...props} />;
}

/** Bulleted list of `LI`. Items are still counted, so `marker` can be a function. */
export function UL({ marker = "•", ...props }: ListProps) {
  return <List kind="ul" marker={marker} first={1} {...props} />;
}

/** Item of the nearest `OL` or `UL`. Outside a list it renders its children alone. */
export function LI({ number, marker, indent, markerSpacing, style, className, children, ...props }: LIProps) {
  rejectRenamed("LI", props, "count", "number");
  return (
    <ListContext.Consumer>
      {(list) => {
        if (!list) return children;
        const n = (list.counter.value = number ?? list.counter.value + 1);
        const m = marker ?? list.marker;
        return (
          <div
            className={cx("list--item", list.itemClass, className)}
            style={mergeStyle(style, {
              "--list--indent": size(indent),
              "--list--marker-spacing": size(markerSpacing),
            })}
            data-marker={typeof m == "string" ? m : m(n)}
            {...props}
          >
            {children}
          </div>
        );
      }}
    </ListContext.Consumer>
  );
}

/** 1 -> A, 26 -> Z, 27 -> AA. For `marker={(n) => toUpperAlpha(n) + ")"}`. */
export function toUpperAlpha(k: number) {
  if (k < 1) return String(k);
  let s = "";
  while (k > 0) {
    k--;
    s = String.fromCharCode(65 + (k % 26)) + s;
    k = Math.floor(k / 26);
  }
  return s;
}

/** 1 -> a, 27 -> aa. */
export function toLowerAlpha(k: number) {
  return toUpperAlpha(k).toLowerCase();
}

const ROMAN: [number, string][] = [
  [1000, "M"],
  [900, "CM"],
  [500, "D"],
  [400, "CD"],
  [100, "C"],
  [90, "XC"],
  [50, "L"],
  [40, "XL"],
  [10, "X"],
  [9, "IX"],
  [5, "V"],
  [4, "IV"],
  [1, "I"],
];

/** 4 -> IV. Numbers outside 1-3999 are returned as digits. */
export function toUpperRoman(k: number) {
  if (k < 1 || k > 3999) return String(k);
  let s = "";
  for (const [value, symbol] of ROMAN) {
    while (k >= value) {
      s += symbol;
      k -= value;
    }
  }
  return s;
}

/** 4 -> iv. */
export function toLowerRoman(k: number) {
  return toUpperRoman(k).toLowerCase();
}
