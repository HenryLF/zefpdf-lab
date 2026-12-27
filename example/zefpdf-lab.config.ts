import { defineConfig } from "zefpdf-lab";

// Showcase of every ui component, and the document to try changes on:
//   bun run example        writes example/example.pdf
//   bun run example:dev    preview on http://localhost:3000
export default defineConfig({
  input: "src/index.tsx",
  output: "example.pdf",
  cacheDir: "dist",
  engine: "chromium",
});
