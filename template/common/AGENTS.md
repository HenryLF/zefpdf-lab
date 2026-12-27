# AGENTS.md

This project builds PDFs with [zefpdf-lab](https://github.com/HenryLF/zefpdf-lab).
Each document is a preact component. It is rendered to static HTML and then
printed to PDF by `chromium` or `weasyprint`.

## Reference, always current

zefpdf-lab is linked into `node_modules`, so its documentation there matches
the installed version. Read it instead of guessing props or options:

- `node_modules/zefpdf-lab/docs/ui.md`: every component, its props, defaults
  and examples.
- `node_modules/zefpdf-lab/docs/build.md`: config keys, CLI flags, output
  layout, dev server.
- `node_modules/zefpdf-lab/example/src/index.tsx`: a document using every
  component.
- `node_modules/zefpdf-lab/MIGRATION.md`: what changed between versions, if a
  build fails after `zefpdf-lab update`.

## How a build works

1. The entry `.tsx` (`input` in `zefpdf-lab.config.ts`) is bundled with Bun into
   the document's folder in `cacheDir` (default `dist/`). It is wiped on every
   build, so never edit anything in it.
2. Its default export is rendered **once, at build time**, with
   `renderToString`, and the result is written to `index.html` there, with the
   bundled css linked in.
3. The PDF engine prints that page:
   - `chromium`: headless print of the page served over http.
   - `weasyprint`: reads `index.html` from disk. It has better support for
     paged-media CSS (`@page` margin boxes, running headers, page counters).

What this means when you write a document:

- **No browser JavaScript runs.** `useState`, `useEffect`, event handlers and
  `fetch` in the browser do nothing. Compute everything while rendering: plain
  top-level `await` in the module or synchronous code in the component.
- The default export must be the document component, and its root should be
  `<Document>` (from `zefpdf-lab/ui/Document`), which renders
  `<html>/<head>/<body>`.
- Importing a `.css` file bundles it. Importing an image or font gives its url
  (declared in `src/global.d.ts`).
- Tailwind is available: `<Document>` imports it, so `className="..."` utility
  classes work.
- Layout is print CSS: use `@page { size: A4; margin: 2cm; }`, `break-before`,
  `break-inside: avoid`, and `mm`/`cm`/`pt` units.

## Commands

Run them from the project root (the folder holding `zefpdf-lab.config.ts`).

```bash
bun run dev         # preview on http://localhost:3000, pdf at /pdf, rebuilds on save
bun run build       # build the document set by input/output in the config
bun run typecheck   # tsc --noEmit
```

Multi-document projects also have:

```bash
bun run build:all   # src/a/b/c/index.tsx -> pdf/a/b/a_b_c.pdf, for every doc
bun run assets      # regenerate assets/index.tsx after adding or renaming images
```

`bun run dev` keeps running. To check a change as an agent, use
`bun run build` (or `build:all`): a bundle error comes back with file, line
and column, and a non-zero exit code means the build failed.

Config keys and CLI flags share their names (`cacheDir` is `--cache-dir`), and
a flag overrides the config: `zefpdf-lab build src/<doc>/index.tsx --output
x.pdf --engine weasyprint`. `zefpdf-lab --help` lists them.

## Project layouts

**single**: one document in `src/index.tsx`.

**multi**: one folder per document, plus shared code through path aliases
(see `tsconfig.json`):

```
assets/        import { logo } from "@assets"   or  import logo from "@assets/logo.svg"
styles/        import "@styles/base.css"
components/    import { Header } from "@components/Header"
src/<doc>/index.tsx    a document; folders can nest (src/reports/q1/index.tsx)
```

- To add a document, create `src/<doc>/index.tsx`. Copying `src/example` is the
  quickest start. `src/index.tsx` itself is not picked up by `build:all`.
- `assets/index.tsx` is generated, so do not edit it: run `bun run assets`. Names
  come from the camelCased path (`icons/arrow-left.svg` -> `iconsArrowLeft`).
- To point `dev`/`build` at another document, change `target` in the config,
  or pass `zefpdf-lab dev src/<doc>/index.tsx`.
- With `output` set to a directory (`pdf` in multi projects), each pdf mirrors
  its document's folder: `src/reports/q1/index.tsx` ->
  `pdf/reports/reports_q1.pdf`.

## Components (`zefpdf-lab/ui`)

Import a module directly (`zefpdf-lab/ui/Titles`): `zefpdf-lab/ui` works too
but bundles the css of every component, KaTeX's included.

Modules: `Document`, `Titles` (`H1`-`H6`), `List` (`OL`, `UL`, `LI`), `Table`
(`Table`, `THeader`, `TEntry`, `TD`, `TH`), `Layout` (`Flex`), `Pages`
(`Page`, `PageBreak`), `Inputs` (`DotLine`, `Options`), `LaTeX`, `Chart`,
`QRCode` (`QrCode`). Props are documented in
`node_modules/zefpdf-lab/docs/ui.md` and on hover in the editor.

Rules that hold for all of them:

- Every component takes `className`, `style` (a css string or an object) and
  the html attributes of its root element (`id`, `data-*`...). Your `style`
  wins over what the component sets.
- A size given as a number is px; give a string for other units (`"5mm"`).
- Titles and list items number themselves. `number` sets one item's number,
  `start` (on `OL`) the first, `marker` replaces the number.

## Rules of thumb

- Do not edit `dist/`, `node_modules/` or the generated `assets/index.tsx`.
  PDFs are build outputs and are gitignored.
- Keep preact as the only JSX runtime. The build forces every `preact` import
  to zefpdf-lab's copy, so do not add React.
- To check a layout, run `bun run build` and open the PDF. Chromium and
  weasyprint can paginate differently, so test with the engine set in the
  config.
- If a build fails with "Input not found", you are not in the project root or
  `input` in the config is wrong.
