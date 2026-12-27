import type { CSSProperties, JSX, SignalLike, Signalish } from "preact";

/** Join class names, skipping anything that is not a non-empty string. */
export function cx(...s: unknown[]) {
  return s.filter((s) => typeof s === "string" && s != "").join(" ");
}

type StyleProp = Signalish<string | CSSProperties | undefined>;

/**
 * Props every component takes: the html attributes of its root element (`id`,
 * `data-*`, `aria-*`, ...), which are forwarded to it, plus `className`,
 * `style` (a css string or an object) and `children`. A component's own
 * `className` and `style` are merged with yours, yours last.
 *
 * `ComponentProps<"table">` is typed for a `<table>` root; the default is
 * `<div>`.
 *
 * The second parameter is the component's own props, which replace any html
 * attribute of the same name (`dir` on `Flex`, `title` on `Document`).
 */
export type ComponentProps<Tag extends keyof JSX.IntrinsicElements = "div", Own = {}> = Omit<
  JSX.IntrinsicElements[Tag],
  "className" | "class" | "style" | "ref" | "key" | keyof Own
> & {
  className?: string;
  style?: StyleProp;
} & Own;

/**
 * Attributes of `<img>` as one object type. Preact types them as a union
 * (an image has either `alt` or an aria label), which `ComponentProps`
 * flattens, so components spreading their props on an `<img>` cast to this.
 */
export type ImgAttributes = JSX.IntrinsicElements["img"];

/** A css length: a bare number is px. */
export type Size = string | number;

/**
 * Css text of a `Size`, for values that end up in a css variable, where a
 * bare number is not a length. `size(5)` -> `"5px"`, `size("2mm")` -> `"2mm"`.
 */
export function size(value: Size | undefined) {
  return typeof value == "number" ? (value == 0 ? "0" : `${value}px`) : value;
}

/**
 * Merge a component's own declarations with the `style` prop it was given,
 * which may be a string, an object or a signal of either. Custom properties
 * and anything the user did not set come from `own`; on a conflict the user's
 * `style` wins.
 */
export function mergeStyle(user: StyleProp, own: CSSProperties): string | CSSProperties {
  const style = isSignal(user) ? user.value : user;

  if (typeof style == "string") {
    // Own declarations first: in a css string the later one wins.
    const ownText = toCssText(own);
    return ownText + style;
  }

  return { ...own, ...style };
}

function isSignal<T>(v: Signalish<T>): v is SignalLike<T> {
  return typeof v == "object" && v !== null && "peek" in v;
}

// Properties preact leaves unitless; every other number gets "px", as it does
// when rendering a style object.
const IS_NON_DIMENSIONAL = /acit|ex(?:s|g|n|p|$)|rph|grid|ows|mnc|ntw|ine[ch]|zoo|^ord|itera/i;

/** Serialize a style object the way preact would: kebab-case names, px on bare numbers. */
function toCssText(style: CSSProperties) {
  return Object.entries(style)
    .filter(([, value]) => value != null && value !== "")
    .map(([name, value]) => {
      const prop = name.startsWith("--") ? name : name.replace(/[A-Z]/g, (c) => "-" + c.toLowerCase());
      const unit =
        typeof value == "number" && value != 0 && !name.startsWith("--") && !IS_NON_DIMENSIONAL.test(name) ? "px" : "";
      return `${prop}:${value}${unit};`;
    })
    .join("");
}

/** A css `<string>` token for `s`, quotes and backslashes escaped. */
export function cssString(s: string | undefined) {
  if (!s) return undefined;
  return `"${s.replace(/[\\"]/g, "\\$&").replace(/\n/g, "\\a ")}"`;
}

/**
 * Stop the build when a prop of 1.x is still used: forwarded to the element
 * as an attribute, it would otherwise be ignored without a word.
 */
export function rejectRenamed(component: string, props: object, old: string, replacement: string) {
  if (old in props) {
    throw new Error(`<${component}>: the "${old}" prop was renamed in 2.0, use ${replacement} (see MIGRATION.md)`);
  }
}
