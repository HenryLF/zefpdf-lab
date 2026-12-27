# Component reference

Components are imported from `zefpdf-lab/ui/<Module>`, or all from
`zefpdf-lab/ui` (see [What gets bundled](build.md#what-gets-bundled)).
[example/src/index.tsx](../example/src/index.tsx) uses every one of them.

| module     | exports |
| ---------- | ------- |
| [`Document`](#document) | `Document` |
| [`Titles`](#titles)     | `H1` ... `H6` |
| [`List`](#list)         | `OL`, `UL`, `LI`, `toUpperAlpha`, `toLowerAlpha`, `toUpperRoman`, `toLowerRoman` |
| [`Table`](#table)       | `Table`, `THeader`, `TEntry`, `TD`, `TH` |
| [`Layout`](#layout)     | `Flex` |
| [`Pages`](#pages)       | `Page`, `PageBreak` |
| [`Inputs`](#inputs)     | `DotLine`, `Options` |
| [`LaTeX`](#latex)       | `LaTeX` |
| [`Chart`](#chart)       | `Chart`, `ChartObj` |
| [`QRCode`](#qrcode)     | `QrCode` |
| `utils`                 | `cx`, `mergeStyle`, `size`, `cssString`, types `ComponentProps`, `Size` |

## Rules shared by every component

- **Html attributes are forwarded.** Besides its own props, a component takes
  the attributes of its root element (`id`, `data-*`, `aria-*`, ...) and puts
  them on it.
- **`className`** is added after the component's own classes.
- **`style`** is a css string or an object. It is merged with what the
  component sets itself, and on a conflict yours wins.
- **Sizes** (`indent`, `margin`, `gap`, `cellPadding`...) are a css length as
  a string (`"5mm"`), or a number, which is always px.
- **Markers** (titles, list items) are generated content: they are not
  selectable text of the element, and `marker` replaces them.

To write your own component with the same contract:

```tsx
import { cx, mergeStyle, type ComponentProps } from "zefpdf-lab/ui/utils";

type NoteProps = ComponentProps<"div", { tone?: "info" | "warn" }>;

export function Note({ tone = "info", className, style, ...props }: NoteProps) {
  return <div className={cx("note", `note--${tone}`, className)} style={mergeStyle(style, {})} {...props} />;
}
```

## Document

Root of every document: renders `<html>`, `<head>` and `<body>`, and imports
tailwind. Root element: `<html>`.

| prop | type | default | |
| ---- | ---- | ------- | - |
| `title` | `string` | `"Document"` | `<title>` of the page and title of the pdf. |
| `header` | `string \| false` | `title` | Text at the top center of every page. `false` for none. |
| `lang` | `string` | `"en"` | Language of the page (hyphenation, quotes). |
| `numbering` | `(Numbering \| undefined)[]` | | Numbering style of the titles, one per level from `H1`. See [Titles](#titles). |
| `nestedNumbering` | `boolean` | `false` | Titles show the numbers of the levels above them: `I`, `I.1`, `I.1.a`. See [Nested numbering](#nested-numbering). |

```tsx
<Document title="Report 2026" header={false} lang="fr">...</Document>
```

The header is the `@top-center` margin box of `@page`, with
`var(--document-title)` as content. Write your own `@page` rule to restyle or
move it.

## Titles

`H1` to `H6`: numbered titles. Each level counts on its own, and restarts
after a title of a higher level, wherever the titles are in the page. Root
element: `<h1>` ... `<h6>`, classes `htitle title--h<n>`.

| prop | type | default | |
| ---- | ---- | ------- | - |
| `number` | `number` | previous + 1 | Number of this title. The following titles of the level count on from it. |
| `marker` | `string` | | Text shown instead of the number (`"§"`, or `""` for nothing). The title still counts. |
| `numbering` | `Numbering` | the level's | Counter style of this title's number. |
| `indent` | size | `0` | Indent of the first line. |
| `markerSpacing` | size | `5px` | Space between the marker and the text. |
| `margin` | size | `15px` | Space above and below. |
| `subsequentSpacing` | size | `0` | Space between this title and a title directly before or after it, instead of `margin`. |

```tsx
<H1>Introduction</H1>            {/* I. Introduction */}
<H2>Scope</H2>                   {/* 1. Scope */}
<H2 number={5}>Later</H2>        {/* 5. Later */}
<H2>Next</H2>                    {/* 6. Next */}
<H2 marker="§">Annex</H2>        {/* § Annex */}
```

### Numbering styles

By default the levels are numbered `I.` `1.` `A.` `a.` `1.` `1.`
(`upper-roman`, `decimal`, `upper-alpha`, `lower-alpha`, `decimal`, `decimal`).

`Numbering` is a css counter style (`"decimal"`, `"upper-roman"`,
`"lower-roman"`, `"upper-alpha"`, `"lower-alpha"`, or any other name css
`counter()` accepts), or `"none"` for no number. The number is followed by a
dot.

```tsx
{/* per level, for the whole document: 1. / 1. / a. ; H4 and below keep their default */}
<Document numbering={["decimal", "decimal", "lower-alpha"]}>

{/* H1 keeps its default, H2 has no number */}
<Document numbering={[undefined, "none"]}>

{/* one title */}
<H2 numbering="upper-roman">Part</H2>
```

### Nested numbering

`nestedNumbering` on `Document` makes each title show the numbers of the
titles it is under, then its own, joined by dots and without a final dot:

```tsx
<Document nestedNumbering numbering={["upper-roman", "decimal", "lower-alpha"]}>
  <H1>First</H1>                        {/* I First */}
  <H2>Nested in First</H2>              {/* I.1 Nested in First */}
  <H3>Nested in Nested in First</H3>    {/* I.1.a Nested in Nested in First */}
  <H1>Second</H1>                       {/* II Second */}
  <H2>Restarts</H2>                     {/* II.1 Restarts */}
</Document>
```

- Levels not given in `numbering` use their default style, so
  `<Document nestedNumbering>` alone gives `I`, `I.1`, `I.1.A`, `I.1.A.a`.
- A level set to `"none"` has no marker and is left out of the levels below:
  with `numbering={["none"]}`, `H2` is `1` and `H3` is `1.A`.
- `number` on a title still sets its own number (`<H3 number={4}>` is
  `I.1.d`), and `marker` still replaces the whole marker of one title.
- `numbering` on a single title replaces its whole marker with its own number
  and a dot (`<H2 numbering="decimal">` is `1.`, not `I.1`).

Order of precedence for one title: `marker`, then its own `numbering`, then
`<Document numbering>`, then the default. This is new in 2.0 and implemented
with css variables (`--title--h<n>--marker`), checked with chromium only so
far.

## List

`OL` (numbered) and `UL` (bulleted) contain `LI` items. Root element of all
three: `<div>`; classes `list--ol`, `list--ul`, `list--item`.

`OL` and `UL`:

| prop | type | default | |
| ---- | ---- | ------- | - |
| `marker` | `string \| (n: number) => string` | `OL`: ``(n) => `${n}.` ``, `UL`: `"•"` | Marker of the items. |
| `start` (`OL` only) | `number` | `1` | Number of the first item. |
| `indent` | size | `5mm` | Indent of each item's first line. |
| `markerSpacing` | size | `5px` | Space between the marker and the text. |
| `itemClass` | `string` | | Class added to every `LI` of this list, before the `LI`'s own `className`. Not passed on to the items of a nested list. |

`LI`:

| prop | type | default | |
| ---- | ---- | ------- | - |
| `number` | `number` | previous + 1 | Number of this item. The following items count on from it. |
| `marker` | `string \| (n: number) => string` | the list's | Marker of this item only. |
| `indent`, `markerSpacing` | size | the list's | For this item only. |

```tsx
import { LI, OL, UL, toLowerAlpha } from "zefpdf-lab/ui/List";

<OL start={3} marker={(n) => `${toLowerAlpha(n)})`} itemClass="step">
  <LI>third</LI>                     {/* c) */}
  <LI number={10}>tenth</LI>          {/* j) */}
  <LI className="last">              {/* k), class "list--item step last" */}
    <UL>
      <LI>nested, with its own counter and no "step" class</LI>
    </UL>
  </LI>
</OL>
```

`UL` items are counted too, so a function `marker` works in a `UL`. An `LI`
outside a list renders its children alone. `toUpperAlpha`, `toLowerAlpha`,
`toUpperRoman` and `toLowerRoman` turn a number into `A`, `a`, `IV`, `iv`.

## Table

`Table` contains rows: `THeader` (a row of `<th>`) and `TEntry` (a row of
`<td>`, with an optional row header). `TD` and `TH` are single cells, for when
a cell needs `colspan`, `rowspan` or its own styling.

### Cells: `content` or children

A row takes its cells as an array in `content`, or as children. Both follow
one rule: **each entry is one cell; an entry that is already a `TD` or `TH`
is used as is, anything else is wrapped in a cell.**

```tsx
<Table>
  <THeader content={["", "Q1", "Q2"]} />
  <TEntry header="Apples" content={[3, <TD colspan={1} cellBg="#eee">4</TD>]} />

  {/* the same row, as children */}
  <TEntry header="Apples">
    {3}
    <TD cellBg="#eee">4</TD>
  </TEntry>
</Table>
```

With children, wrap a cell made of several nodes in `<>...</>` (or `TD`):
`<TEntry><>Total: <b>7</b></><>ok</></TEntry>` is two cells. `null` and
`false` children are dropped, as everywhere in JSX; for an empty cell use
`content` (where `null` is an empty cell) or `<TD />`. Given both, `content`
cells come first.

### Header rows repeat on every page

The `THeader` rows that come first in a `Table`, as its direct children, are
put in a `<thead>`: when the table continues on another page, they are printed
again at the top. A `THeader` after a `TEntry`, or one rendered by a component
of yours, stays where it is in the `<tbody>`.

### Props

Styling props, accepted by `Table`, `THeader`, `TEntry`, `TD` and `TH`. Set on
the table they apply to every cell; a row or a cell overrides them for itself.

| prop | type | default | |
| ---- | ---- | ------- | - |
| `cellBg` | `string` | | Background of `<td>` cells. |
| `headerBg` | `string` | | Background of `<th>` cells. |
| `cellPadding` | size | `5px` | Padding of the cells. |
| `borderWidth` | size | `1px` | Width of the lines between rows and between columns. |
| `borderColor` | `string` | `black` | |
| `borderStyle` | `"solid" \| "dashed" \| "dotted" \| "double" \| "groove" \| "ridge" \| "inset" \| "outset" \| "none"` | `"solid"` | `"none"` removes the lines. |

| component | own props | root, classes |
| --------- | --------- | ------------- |
| `Table` | `headerClass`: class added to the `<th>` that `THeader`/`TEntry` generate. `cellClass`: class added to the `<td>` that `TEntry` generates. | `<table>`, `table--container` |
| `THeader` | `content`, children | `<tr>`, `table--header-row` |
| `TEntry` | `content`, children, `header`: first cell of the row, as `<th scope="row">` | `<tr>`, `table--cell-row` |
| `TD` | attributes of `<td>` (`colspan`, `rowspan`, `headers`) | `<td>`, `table--cell` |
| `TH` | attributes of `<th>` (`colspan`, `rowspan`, `scope`) | `<th>`, `table--header` |

`headerClass` and `cellClass` are not added to a `TD`/`TH` you write yourself:
give it its own `className`.

## Layout

`Flex`: a flex container. Root element: `<div>` (`<span>` with `inline`, so
it can sit inside a paragraph), class `flexbox`.

| prop | type | default | |
| ---- | ---- | ------- | - |
| `dir` | `"row" \| "row-reverse" \| "column" \| "column-reverse"` | `"row"` | `flex-direction`. |
| `gap` | size | | Space between the children. |
| `align` | `"normal" \| "stretch" \| "center" \| "start" \| "end" \| "flex-start" \| "flex-end"` | | `align-items`: placement across the direction. |
| `justify` | `"center" \| "start" \| "end" \| "space-between" \| "space-around" \| "space-evenly"` | | `justify-content`: placement along the direction. |
| `wrap` | `boolean \| "reverse"` | `false` | Let the children wrap onto several lines. |
| `inline` | `boolean` | `false` | `inline-flex`: the box flows in the text instead of taking the full width. |

```tsx
<Flex justify="space-between" align="center" gap="1cm">
  <img src={logo} />
  <H1>Title</H1>
</Flex>
```

## Pages

Root element of both: `<div>`.

| component | |
| --------- | - |
| `Page` | A block as tall as one page, followed by a page break. |
| `PageBreak` | Forces a new page. |

| prop | type | |
| ---- | ---- | - |
| `page` | `string` | Name of the `@page` rule to use: `@page cover { margin: 0 }` in your css, then `<Page page="cover">`. On `PageBreak`, applies to the pages that follow. |

## Inputs

### DotLine

Lines to write on. Root element: one `<span>` per line, classes `dotline
dotline--block|fill|fixed`; other props go to every line.

| prop | type | default | |
| ---- | ---- | ------- | - |
| `count` | `number` | `1` | Number of lines. |
| `inline` | `boolean` | `false` | Inline, filling the rest of the current text line, then breaking it. |
| `width` | size | | Inline, with this width. Ignored with `inline`. |
| `lineHeight` | size | `6mm` | Height of each line. |
| `lineStyle` | `"dotted" \| "dashed" \| "none"` | `"dotted"` | `"none"` keeps the space without drawing a line. |

Without `inline` or `width`, each line is a block as wide as its container.

```tsx
<p>Name: <DotLine width="5cm" /> Date: <DotLine inline /></p>
<DotLine count={4} lineStyle="dashed" />
```

### Options

Checkbox choices: each child is one option. It is a `UL`, and takes its props
(`marker` defaults to `"▢"`, `indent` to `0`); class `options`.

| prop | type | default | |
| ---- | ---- | ------- | - |
| `columns` | `number` | one per option | Number of columns the options are laid out in. |

```tsx
<Options columns={2}>
  <>Yes</>
  <>No</>
  <>Does not apply</>
</Options>
```

## LaTeX

A formula rendered by KaTeX at build time. Root element: `<span>`, class
`latex`, so it can sit inside a paragraph.

| prop | type | default | |
| ---- | ---- | ------- | - |
| children or `tex` | `string` | | The formula. In JSX, write it as a string expression: `{"\\frac{a}{b}"}`, or `` {String.raw`\frac{a}{b}`} ``. |
| `displayMode` | `boolean` | `false` | KaTeX display mode: on its own line, centered, in display style. |
| `noFormatNumber` | `boolean` | `false` | Leave numbers as written. |
| `chemical` | `boolean` | `false` | Chemistry: the formula is wrapped in mhchem's `\ce{...}`. Numbers are left as written. |

By default numbers are typeset the French way: `1234567.891` becomes
`1 234 567,891` (thin spaces between groups of three digits, decimal comma),
and a space before a letter is kept (`3 m` stays `3 m`).

```tsx
<p>The area is <LaTeX>{"12.5 m^2"}</LaTeX>.</p>
<LaTeX displayMode tex="\int_0^1 x^2\,dx" />
<LaTeX chemical>{"2H2 + O2 -> 2H2O"}</LaTeX>
```

## Chart

A [chart.js](https://www.chartjs.org) chart drawn at build time and embedded
as a png. Root element: `<img>`.

| prop | type | default | |
| ---- | ---- | ------- | - |
| `config` | chart.js `ChartConfiguration` | required | `{ type, data, options }`. |
| `width` | `number` | `800` | Width in css px, which chart.js lays the chart out for. |
| `height` | `number` | `500` | Height in css px. |
| `scale` | `number` | `2` | Pixels drawn per css px. 2 is sharp in print; 1 gives a png four times smaller. |

`width` and `height` decide how big labels and lines are relative to the
chart; size the image on the page with `style`:

```tsx
<Chart
  style={{ width: "10cm", height: "auto" }}
  config={{ type: "bar", data: { labels: ["a", "b"], datasets: [{ label: "n", data: [1, 2] }] } }}
/>
```

`ChartObj` is chart.js's `Chart` class, to register plugins or set
`ChartObj.defaults`.

## QRCode

`QrCode`: a QR code generated at build time. Root element: `<img>`.

| prop | type | default | |
| ---- | ---- | ------- | - |
| `href` | `string` | required | What the code encodes: usually a link, any text works. |
| `size` | `number` | `200` | Width and height in px. Use `style` for other units. |

```tsx
<QrCode href="https://example.com" style={{ width: "3cm", height: "3cm" }} />
```
