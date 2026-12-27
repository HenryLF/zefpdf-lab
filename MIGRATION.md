# Migrating a project from zefpdf-lab 1.x to 2.0

2.0 renames a few build options and three props, fixes bugs that can change
how a pdf looks, and adds some optional features. This guide lists everything
an existing project has to change, then everything that changes by itself.

Projects depend on `link:zefpdf-lab`, so **every project on the machine moves
to 2.0 at once** when you run `zefpdf-lab update`. Until a project is
migrated, its build stops on the first renamed option or prop with a message
naming the replacement; no renamed name is ignored in silence.

## Steps

1. `zefpdf-lab update`, then `zefpdf-lab --version` should print `2.0.0`.
2. Edit `zefpdf-lab.config.ts` ([Config file](#1-config-file)).
3. Fix scripts or commands using old flags ([CLI flags](#2-cli-flags)).
4. Run `bun run typecheck`: it reports every renamed prop
   ([Props](#3-props)).
5. Run `bun run build` (or `build:all`) and compare the pdf with the previous
   one, with [Changes that need no edit](#4-changes-that-need-no-edit-but-can-change-a-pdf)
   at hand.
6. Optional: replace the project's `AGENTS.md`, which describes 1.x:
   `cp node_modules/zefpdf-lab/template/common/AGENTS.md AGENTS.md`

## 1. Config file

| 1.x | 2.0 |
| --- | --- |
| `outdir` | `cacheDir` |
| `dev` | removed: run `zefpdf-lab dev` |

```diff
 export default defineConfig({
   input: "src/index.tsx",
   output: "my-doc.pdf",
-  outdir: "dist",
+  cacheDir: "dist",
   engine: "chromium",
   port: 3000,
 });
```

Every project created by `zefpdf-lab create` has `outdir` in its config, so
every project needs this edit. `input`, `output`, `engine`, `port`, `paths`
and `watch` are unchanged.

The config is now checked: a key that does not exist (a typo such as `ouput`,
which 1.x ignored), an unknown engine or a `port` that is not a whole number
stops the build.

## 2. CLI flags

Each config key now has a flag of the same name.

| 1.x | 2.0 |
| --- | --- |
| `--out <file.pdf>` (build, dev) | `--output <file.pdf>` |
| `--out <dir>` (build-all) | `--output <dir>` |
| `--outdir <dir>` | `--cache-dir <dir>` |
| `build --dev` | `zefpdf-lab dev` |
| `assets --out <file>` | `assets --output <file>` |

New: `--input <file.tsx>` (same as giving the input as first argument),
`build-all --jobs <n>`, `zefpdf-lab --version`. `--port` is now accepted by
`dev` only.

The `package.json` scripts written by `create` (`zefpdf-lab dev`, `build`,
`build-all`, `assets`) use none of these flags and keep working. To find
others:

```bash
grep -rnE -- '--(out|outdir|dev)\b' package.json *.sh .github 2>/dev/null
```

## 3. Props

Only numbering props were renamed, so that one name has one meaning:
`number` is an item's own number, `start` is where a list begins.

| component | 1.x | 2.0 |
| --------- | --- | --- |
| `H1` ... `H6` | `count={n}` | `number={n}` |
| `LI` | `count={n}` | `number={n}` |
| `OL` | `count={n}` | `start={n + 1}` |

**`OL` is off by one.** `count` was the number *before* the first item
(`count={4}` started the list at 5). `start` is the number *of* the first
item, so `count={4}` becomes `start={5}`.

```diff
-<OL count={4}>
+<OL start={5}>
   <LI>fifth</LI>
-  <LI count={10}>tenth</LI>
+  <LI number={10}>tenth</LI>
 </OL>
-<H2 count={3}>Third</H2>
+<H2 number={3}>Third</H2>
```

`DotLine`'s `count` (the number of lines) is **not** renamed. Nor are
`inline`, `displayMode`, `noFormatNumber`, `href` or any other prop.

`bun run typecheck` reports each remaining `count` as an unknown prop, with
file and line. The build also stops on the first one it renders:

```
<OL>: the "count" prop was renamed in 2.0, use start (the number of the first item: count + 1) (see MIGRATION.md)
```

The build names the component but not the file, so typecheck is the quicker
way to find them all. To search by hand:

```bash
grep -rnE '<(OL|LI|H[1-6])\b[^>]*\bcount=' src components
```

(it only finds a `count` on the same line as the tag.)

### Types

If your own components use zefpdf-lab's prop types:

| 1.x | 2.0 |
| --- | --- |
| `ComponentProps` (`className`, `style`, `children`) | `ComponentProps<"div">`: the same, plus the html attributes of the root element. `ComponentProps` alone still works. `ComponentProps<"td", { mine?: string }>` adds own props. |
| `ListContainerProps` | `ListProps` (`UL`), `OLProps` (`OL`) |
| `ListProps` on `LI` | `LIProps` |
| `TableItemsProps` | `THeaderProps`, `TEntryProps` |
| `className` could be a signal | `className` is a `string` |

The prop types are now type aliases instead of interfaces; `interface X
extends TitleProps {}` still works.

## 4. Changes that need no edit but can change a pdf

Check these against your documents. Each one is a bug fix or a consequence of
one.

### Titles

- **Sub-numbering restarts under a new title of a higher level, everywhere.**
  In 1.x, with chromium, an `H2` after a second `H1` carried on from the
  previous section (`I.` `1.` `2.` `II.` `3.`); it is now `II.` `1.`. The same
  holds for titles placed in different containers (`Flex`, `Page`, your own
  components). This uses css `counter-set` instead of `counter-reset`; it was
  checked with chromium only.
- `number={0}` is applied (1.x ignored `count={0}`).

### Sizes given as numbers

`indent`, `markerSpacing`, `margin`, `subsequentSpacing` (titles and lists),
`cellPadding`, `borderWidth` (tables) and `lineHeight` (`DotLine`) took a
number in 1.x but ignored it: `indent={5}` did nothing. A number is now px
everywhere. A document that passed numbers to these props will see them
applied for the first time. Strings (`"5mm"`) behave as before.

### `style`

Your `style` now wins over what a component sets. In 1.x it was the reverse,
so a declaration that conflicted with the component's own was dropped: for
example `<Page style={{ height: "50vh" }}>` kept `100vh`, and `style={{ gap:
... }}` on a `Flex` without a `gap` prop was erased. Such declarations now
apply.

### Table

- The `THeader` rows at the top of a `Table` are in a `<thead>`: they repeat
  at the top of each page when a table breaks across pages. Css that selected
  header rows through `tbody` (`tbody > .table--header-row`) no longer matches
  them.
- `cellBg`, `headerBg`, `cellPadding`... on a `TD` or `TH` no longer also
  appear as html attributes on the cell.
- `<TEntry header={0}>` renders its header.

### Layout, LaTeX

- `Flex` without `wrap` now really is `flex-wrap: nowrap` (1.x wrote the
  invalid `no-wrap`, which browsers ignored; the visible result is the same
  unless your own css set `flex-wrap` on `.flexbox`, which the inline style
  now overrides).
- `<Flex inline>` and `LaTeX` render a `<span>` instead of a `<div>`. Inside a
  `<p>`, a `<div>` ended the paragraph, so the text after it lost the
  paragraph's styling and an inline `Flex` started on a new line. Css
  selecting `div.latex` or `div.flexbox` must drop the `div`.
- `LaTeX` with several children (`<LaTeX>{a}{b}</LaTeX>`) joins them directly;
  1.x put a comma between them.

### Document

- The page header fell back to the literal text `test` in one case; it is now
  absent when there is nothing to show.
- New `header` prop. The default is unchanged (the `title`, at the top center
  of every page); `header={false}` removes it, `header="..."` sets another
  text.
- `className` and other attributes given to `Document` are now put on
  `<html>` (1.x dropped them).

### Chart

Charts are drawn at twice the resolution (`scale`, default 2): sharper in
print, and the embedded png is about four times larger. `scale={1}` gives the
1.x output. Layout is unchanged.

### Class order

A component's own classes now always come first in the `class` attribute,
then `itemClass`/`headerClass`/`cellClass`, then your `className` (1.x was
inconsistent). Css specificity does not depend on this order; only code
matching the exact attribute string is affected.

## 5. Changes in the build that need no edit

- **Cache layout.** Each document has its own folder in `cacheDir`, also for
  `build` and `dev`: `dist/index.html` is now `dist/_root/index.html` (single
  projects) or `dist/<doc>/index.html`. Building one document no longer wipes
  the others' bundles. `dist/.chromium/` holds one browser profile per
  document (a few MB each); it can be deleted at any time.
- **Much smaller cache, faster builds.** The ~70 MB of native canvas binaries
  are no longer copied into the cache on each build, and importing from
  `zefpdf-lab/ui` no longer bundles chart.js and KaTeX's JavaScript when they
  are not used. On the reference machine a small document went from 4.3 s and
  70 MB to 2.0 s and 2.5 MB.
- **Project root.** With `--config path/to/zefpdf-lab.config.ts`, the project
  root (what `dev` watches, where `src/` is looked up for `build-all` and for
  the output layout) is the config's folder. In 1.x it was the current
  folder. Nothing changes when commands are run from the project root.
- **`build-all` builds several documents at a time** (`--jobs`, default: the
  number of cpus, at most 4; `--jobs 1` for one at a time). It prints one line
  per document when done, in order of completion, instead of a block per
  document in alphabetical order.
- **Chromium uses its own profile**, in the cache, instead of your browser's
  default profile.
- **A missing engine is reported before building**:
  `chromium not found ("chromium"): install it, set paths.chromium ...`.
- **`dev`**: `/pdf` answers 404 while no pdf exists (first build failed).
  The pdf file is still reprinted on every save that changes the page.

## 6. New, optional

| | |
| - | - |
| Table rows take children | `<TEntry header="Apples">{3}{4}</TEntry>`, equivalent to `content={[3, 4]}`. |
| `Document` `header` | `header={false}` or another text. |
| Title numbering styles | `<Document numbering={["decimal", "decimal", "lower-alpha"]}>`, `<H2 numbering="none">`. Proof of concept: off unless used, checked with chromium only. |
| Nested title numbering | `<Document nestedNumbering numbering={["upper-roman", "decimal", "lower-alpha"]}>` gives `I`, `I.1`, `I.1.a`. Off unless used, checked with chromium only. |
| Html attributes everywhere | `id`, `data-*`, `aria-*` on any component: `<H1 id="intro">`. |
| `Chart` `scale` | Resolution of the png. |
| `build-all --jobs n` | Documents built at a time. |
| `--input`, `--version` | |

Reference: [docs/ui.md](docs/ui.md), [docs/build.md](docs/build.md).

## Not tested

weasyprint was not available where 2.0 was developed: everything above was
checked with chromium. With weasyprint, look in particular at title numbering
(`counter-set`, and the `numbering` props), the repeated table header and the
page header.
