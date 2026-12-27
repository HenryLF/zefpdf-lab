import { defineConfig } from "zefpdf-lab";

// Paths are relative to this file. Each key has a CLI flag of the same name
// that overrides it (--input, --output, --cache-dir, --engine, --port).
// Reference: node_modules/zefpdf-lab/docs/build.md
export default defineConfig({
  // entry .tsx whose default export is the document component
  input: "src/index.tsx",
  // where the pdf is written
  output: "{{name}}.pdf",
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
