# zefpdf-lab

Write documents as preact components, get a PDF (through weasyprint or chromium).

- [docs/build.md](docs/build.md): config file, CLI, output layout, dev server
- [docs/ui.md](docs/ui.md): every component and its props
- [MIGRATION.md](MIGRATION.md): updating a 1.x project to 2.0

## Install / update

Needs [bun](https://bun.com) and `weasyprint` or `chromium` on your PATH.

```bash
curl -fsSL https://raw.githubusercontent.com/HenryLF/zefpdf-lab/main/install.sh | bash
```

Run `zefpdf-lab update` (or the same command again) to update to the latest `main`. It clones the repo
into `~/.local/share/zefpdf-lab` (override with `ZEFPDF_LAB_HOME`) and runs
`bun link`, which puts it in bun's global `node_modules` and the `zefpdf-lab`
command in `~/.bun/bin`. Projects depend on `link:zefpdf-lab`, so they all
pick up the update. `zefpdf-lab --version` prints the installed version.

## New project

```bash
zefpdf-lab create my-doc   # asks the project type, or pass --type single|multi
```

**single**: one document in `src/index.tsx`.

```bash
bun run dev     # preview on http://localhost:3000 (pdf at /pdf), rebuilds on save
bun run build   # writes my-doc.pdf
```

**multi**: one folder per document, sharing code through path aliases.

```
assets/        import { logo } from "@assets"   (bun run assets regenerates the barrel)
styles/        import "@styles/base.css"
components/    import { Header } from "@components/Header"
src/<doc>/index.tsx    (any depth: src/reports/q1/index.tsx)
```

```bash
bun run build:all   # src/a/b/c/index.tsx -> pdf/a/b/a_b_c.pdf, for every doc, several at a time
bun run dev         # the document set by input in zefpdf-lab.config.ts
bun run build
```

## A document

```tsx
import { Document } from "zefpdf-lab/ui/Document";
import { LI, OL } from "zefpdf-lab/ui/List";
import { TEntry, THeader, Table } from "zefpdf-lab/ui/Table";
import { H1, H2 } from "zefpdf-lab/ui/Titles";

export default function Doc() {
  return (
    <Document title="Report">
      <H1>Results</H1>
      <H2>Steps</H2>
      <OL>
        <LI>Measure</LI>
        <LI>Compare</LI>
      </OL>
      <Table headerBg="#eee">
        <THeader content={["", "Q1", "Q2"]} />
        <TEntry header="Apples" content={[3, 4]} />
      </Table>
    </Document>
  );
}
```

Every component takes `className`, `style` and the html attributes of its
root element. The full list is in [docs/ui.md](docs/ui.md), and
[example/](example/src/index.tsx) is a document using all of them.

## Settings

Settings live in `zefpdf-lab.config.ts`, found in the current folder or given
with `--config`. Every key has a CLI flag of the same name, which overrides it:

| config key | flag          |                                                        |
| ---------- | ------------- | ------------------------------------------------------ |
| `input`    | `--input`     | entry `.tsx` (also the first argument of `build`/`dev`) |
| `output`   | `--output`    | pdf file, or a directory mirroring `src/`              |
| `cacheDir` | `--cache-dir` | bundle and `index.html` of each document               |
| `engine`   | `--engine`    | `weasyprint` or `chromium`                             |
| `port`     | `--port`      | dev server port                                        |

```
zefpdf-lab build [input.tsx] [flags]    write the pdf of one document
zefpdf-lab dev   [input.tsx] [flags]    serve it, rebuild html and pdf on every change
zefpdf-lab build-all [flags] [--jobs n] build every src/<doc>/index.tsx
zefpdf-lab assets [dir] [--output file] barrel of every image in dir (default assets)
zefpdf-lab create <dir> [--type single|multi]
zefpdf-lab update                       install the latest main
```

Details and defaults: [docs/build.md](docs/build.md), or `zefpdf-lab --help`.

## Working on zefpdf-lab itself

```bash
bun install
bun test              # build options and components
bun run typecheck
bun run example       # builds example/example.pdf, a showcase of every component
bun run example:dev   # the same on http://localhost:3000, rebuilt on save
```

The CLI entry (`src/cli`) only dispatches. Build commands are in `src/build`:
`options.ts` is the single table of flags and config keys, `config.ts` loads
the config, `context.ts` resolves one document's settings, `html.ts` bundles
and renders, `pdf.ts` prints, `dev.ts` serves and watches, `all.ts` is
`build-all`. Components are in `src/ui`, one module each. Project templates
are `template/common` plus `template/single` or `template/multi`.
