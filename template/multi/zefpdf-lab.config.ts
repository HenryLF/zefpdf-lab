import { defineConfig } from "zefpdf-lab";

const target = "src/example";

// Paths are relative to this file. Each key has a CLI flag of the same name
// that overrides it (--input, --output, --cache-dir, --engine, --port).
// Reference: node_modules/zefpdf-lab/docs/build.md
//
// `bun run dev` / `bun run build` work on the one document set by `input`:
// point `target` at another src/<doc> to switch. `bun run build:all` ignores
// `input` and builds every index.tsx under src/, at any depth.
//
// Pdfs go to the `output` directory, which mirrors src/:
// src/reports/q1/index.tsx -> pdf/reports/reports_q1.pdf.
export default defineConfig({
  // entry .tsx whose default export is the document component
  input: `${target}/index.tsx`,
  // pdf directory (a path ending in .pdf writes that single file instead)
  output: "pdf",
  // build cache: bundle and index.html of each document, in dist/<doc>
  cacheDir: "dist",
  // "weasyprint" or "chromium", must be installed
  engine: "chromium",
  // dev server port (`bun run dev`)
  port: 3000,
  // engine binaries, if not on PATH under these names
  // paths: { weasyprint: "weasyprint", chromium: "chromium" },
  // dev rebuild settings
  // watch: { debounceMs: 100, ignore: ["node_modules", "dist", ".git"] },
});
