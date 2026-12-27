import { rm } from "node:fs/promises";
import { basename, dirname, join, relative } from "node:path";
import type { BunPlugin } from "bun";
import tailwind from "bun-plugin-tailwind";
import type { Context } from "./types";

/**
 * Packages that are never copied into a document's bundle: the bundle imports
 * this package's installed copy instead, by absolute path (a bundle only ever
 * runs on the machine that built it). `@napi-rs/canvas` ships ~70 MB of
 * native binaries, which the bundler would otherwise copy on every build.
 */
const external = /^@napi-rs\/canvas$/;

/**
 * One preact instance for the document, the ui components and renderToString,
 * or hooks break. All three are bundled, and every preact import resolves to
 * this package's copy, whichever project the document lives in.
 */
const ownPackages: BunPlugin = {
  name: "own-packages",
  setup(build) {
    build.onResolve({ filter: /^preact(\/.*)?$|^preact-render-to-string$/ }, (args) => ({
      path: Bun.resolveSync(args.path, import.meta.dir),
    }));
    build.onResolve({ filter: external }, (args) => ({
      path: Bun.resolveSync(args.path, import.meta.dir),
      external: true,
    }));
  },
};

/** In-memory entry, next to the document, whose default export renders it to a string. */
function renderEntry(input: string) {
  const path = join(dirname(input), "__zefpdf-lab__.ts");
  const source = `import { h } from "preact";
import { renderToString } from "preact-render-to-string";
import Doc from ${JSON.stringify("./" + basename(input))};
export default () => renderToString(h(Doc, null));
`;
  return { path, source };
}

export type Bundle = {
  /** absolute path of the bundled entry, which default-exports a render function */
  entry: string;
  /** css outputs, relative to bundleDir */
  css: string[];
};

/** Bundle the document into `context.bundleDir`. */
export async function bundle(context: Context): Promise<Bundle> {
  // A fresh folder and hashed names give every rebuild a new module path, so
  // Bun's module cache never serves a previous bundle.
  await rm(context.bundleDir, { recursive: true, force: true });

  const entry = renderEntry(context.input);
  const result = await Bun.build({
    entrypoints: [entry.path],
    files: { [entry.path]: entry.source },
    outdir: context.bundleDir,
    target: "bun",
    // Assets resolve next to index.html, for chromium (served) and weasyprint (file).
    publicPath: "./",
    naming: "[name]-[hash].[ext]",
    // Documents may live outside this project and its tsconfig.
    jsx: { runtime: "automatic", importSource: "preact" },
    // Report failures through result.logs, which carry file and line.
    throw: false,
    plugins: [ownPackages, tailwind],
  });

  if (!result.success) {
    const lines = result.logs.map((log) => {
      const at = log.position;
      return at ? `${at.file}:${at.line}:${at.column} ${log.message}\n  ${at.lineText}` : log.message;
    });
    throw new Error(lines.join("\n"));
  }

  const output = result.outputs.find((o) => o.kind == "entry-point" && o.path.endsWith(".js"));
  if (!output) throw new Error("Bundle produced no entry point");

  return {
    entry: output.path,
    css: result.outputs.filter((o) => o.path.endsWith(".css")).map((o) => relative(context.bundleDir, o.path)),
  };
}

/** Render a bundle to `context.html` and return the page written. */
export async function renderHTML(context: Context, { entry, css }: Bundle) {
  const render: () => string = (await import(entry)).default;
  const links = css.map((href) => `<link rel="stylesheet" href="./${href}">`).join("");
  const html = "<!doctype html>" + render().replace("</head>", `${links}</head>`);

  await Bun.write(context.html, html);
  return html;
}

export async function buildHTML(context: Context) {
  return renderHTML(context, await bundle(context));
}
