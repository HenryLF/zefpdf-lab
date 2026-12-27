import { mergeStyle, type ComponentProps } from "./utils";

export type PageProps = ComponentProps<
  "div",
  {
    /** Name of the `@page` rule to use (`@page cover { ... }` -> `page="cover"`). */
    page?: string;
  }
>;

/** A block as tall as one page, followed by a page break. */
export function Page({ page, style, ...props }: PageProps) {
  return <div style={mergeStyle(style, { page, breakAfter: "page", height: "100vh" })} {...props} />;
}

/** Forces a new page. With `page`, the pages that follow use that named `@page`. */
export function PageBreak({ page, style, ...props }: PageProps) {
  return (
    <div
      style={mergeStyle(style, {
        page,
        height: 0,
        width: 0,
        visibility: "hidden",
        breakBefore: "page",
      })}
      {...props}
    />
  );
}
