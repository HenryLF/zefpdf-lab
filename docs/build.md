# Build reference

How a document becomes a pdf, the config file, and the CLI. Component
reference: [ui.md](ui.md).

## How a build works

1. The entry `.tsx` (`input`) is bundled with Bun into the document's cache
   folder, `<cacheDir>/<document>`. The folder is wiped on every build.
2. The entry's default export is rendered once with `renderToString`, and the
   page is written to `index.html` in that folder, with the bundled css linked.
3. The engine prints that page to `output`:
   - `chromium`: headless print of the page, served over http.
   - `weasyprint`: reads `index.html` from disk. Better support for paged-media
     css (`@page` margin boxes, running headers, page counters).

No browser JavaScript runs: `useState`, `useEffect` and event handlers do
nothing. Compute everything while rendering (top-level `await` in the module,
or synchronous code in the component).

## Config file

`zefpdf-lab.config.ts` (or `.js`, `.json`) in the project root, default-exporting
`defineConfig({...})`. It is looked up in the current folder, or given with
`--config`. Its folder is the project root, and paths in it are relative to it,
so a config works the same from any current folder.

```ts
import { defineConfig } from "zefpdf-lab";

export default defineConfig({
  input: "src/index.tsx",
  output: "my-doc.pdf",
  cacheDir: "dist",
  engine: "chromium",
  port: 3000,
});
```

| key        | default             | meaning |
| ---------- | ------------------- | ------- |
| `input`    | `"src/index.tsx"`   | Entry `.tsx` whose default export is the document component. |
| `output`   | `"output.pdf"`      | A path ending in `.pdf` is the pdf file. Anything else is a directory mirroring `src/` (see [Output layout](#output-layout)). |
| `cacheDir` | `"dist"`            | Build cache. Each document's bundle and `index.html` go in `<cacheDir>/<document>`. Never edit it. |
| `engine`   | `"weasyprint"`      | `"weasyprint"` or `"chromium"`. Must be installed. |
| `port`     | `3000`              | Port of the `dev` server. |
| `paths`    | `{ weasyprint: "weasyprint", chromium: "chromium" }` | Engine binaries: a name on the PATH, or a path. Merged key by key, so `{ chromium: "google-chrome" }` keeps the weasyprint default. |
| `watch`    | `{ debounceMs: 100, ignore: ["node_modules", "dist", ".git"] }` | `dev` only. Rebuild `debounceMs` after the last change; skip changes under a folder named in `ignore`. Merged key by key. |

An unknown key, a key of 1.x (`outdir`, `dev`), an unknown engine or a port
that is not a whole number stops the build with a message naming the key.

## CLI

Every top-level config key has a flag of the same name, in kebab-case. A flag
overrides the config. Paths given as flags are relative to the current folder.

```
zefpdf-lab build     [input.tsx] [--config file] [--input file.tsx] [--output file.pdf|dir]
                     [--cache-dir dir] [--engine weasyprint|chromium]
zefpdf-lab dev       [input.tsx] (same flags as build) [--port n]
zefpdf-lab build-all [--config file] [--output dir] [--cache-dir dir]
                     [--engine weasyprint|chromium] [--jobs n]
zefpdf-lab assets    [dir] [--output file]
zefpdf-lab create    <dir> [--type single|multi]
zefpdf-lab update
zefpdf-lab --version
zefpdf-lab --help
```

| flag | config key | commands |
| ---- | ---------- | -------- |
| `-c`, `--config <file>` | | build, dev, build-all |
| `--input <file.tsx>` (or the first argument) | `input` | build, dev |
| `--output <file.pdf\|dir>` | `output` | build, dev, build-all |
| `--cache-dir <dir>` | `cacheDir` | build, dev, build-all |
| `--engine <weasyprint\|chromium>` | `engine` | build, dev, build-all |
| `--port <n>` | `port` | dev |
| `-j`, `--jobs <n>` | | build-all |

`paths` and `watch` are set in the config file only.

### build

Writes the pdf of one document, and exits with a non-zero code on failure. A
bundle error is reported with file, line and column.

### dev

Serves the document and rebuilds on every change in the project root:

- `http://localhost:<port>/` is the html preview, reloaded after each rebuild.
- `http://localhost:<port>/pdf` is the pdf.
- The pdf file (`output`) is reprinted on every change, so a pdf viewer
  watching the file follows along. When a change leaves the page identical,
  the print is skipped: the pdf would be identical too.

Changes to pdf files, to `cacheDir`, and under the folders named in
`watch.ignore` do not trigger a rebuild.

### build-all

Builds every `src/**/index.tsx` that is in a folder of its own
(`src/index.tsx` itself is not included), `--jobs` documents at a time
(default: the number of cpus, at most 4). `input` is ignored; the rest of the
config applies to every document. It always writes to a directory: `--output`,
else the config's `output`, else `pdf/` when that `output` is a `.pdf` file.

One line is printed per document when it is done. If any fails, the others
are still built, the errors are printed, and the exit code is non-zero.

### assets

Writes a barrel exporting the url of every image under `dir` (default
`assets`) to `<dir>/index.tsx` (or `--output`), so documents can
`import { logo } from "@assets"`. Names are the camelCased path:
`icons/arrow-left.svg` -> `iconsArrowLeft`. Rerun it after adding or renaming
images.

## Output layout

When `output` is a directory, a document's pdf mirrors its place in `src/`.
The document's own folder is not a directory of the output but ends the pdf's
name, which is the whole path joined with `_`:

```
src/report/index.tsx         -> <output>/report.pdf
src/reports/q1/index.tsx     -> <output>/reports/reports_q1.pdf
src/a/b/c/index.tsx          -> <output>/a/b/a_b_c.pdf
src/index.tsx                -> <output>/index.pdf
```

The cache folder of a document is flat, named after the same path:

```
src/reports/q1/index.tsx     -> <cacheDir>/reports__q1/
src/index.tsx                -> <cacheDir>/_root/
drafts/x.tsx (outside src/)  -> <cacheDir>/_drafts__x/
```

## What gets bundled

- Importing a `.css` file bundles it. Importing an image or a font gives its
  url, next to `index.html`.
- Tailwind is available: `Document` imports it.
- `preact` always resolves to zefpdf-lab's own copy, so the document, the
  components and the renderer share one instance. Do not add React.
- `zefpdf-lab/ui` (the barrel) only bundles the JavaScript of the components
  you use, but the css of all of them, including KaTeX's (about 1.4 MB with
  its fonts). Import `zefpdf-lab/ui/<Module>` to keep the page small.

## Working on zefpdf-lab itself

```bash
bun install
bun test              # unit tests of the build options and of every component
bun run typecheck
bun run example       # builds example/, a document using every component
bun run example:dev   # the same, served on http://localhost:3000
```
