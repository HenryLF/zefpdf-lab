export type PdfEngine = "weasyprint" | "chromium";

/**
 * Every setting of a run. `defaults` (config.ts) is the base, the config file
 * is merged over it, and CLI flags override both. Each top-level key has a
 * flag of the same name (`cacheDir` -> `--cache-dir`), see options.ts.
 */
export type Config = {
  /** entry .tsx whose default export is the document component */
  input: string;
  /** pdf file (`*.pdf`), or a directory mirroring `src/` (`src/a/b/c/index.tsx` -> `<output>/a/b/a_b_c.pdf`) */
  output: string;
  /** build cache: each document's bundle and index.html go in `<cacheDir>/<document id>`, wiped on every build */
  cacheDir: string;
  engine: PdfEngine;
  /** dev server port */
  port: number;
  /** engine binaries: a name on the PATH, or a path */
  paths: { weasyprint: string; chromium: string };
  /** dev rebuilds: wait `debounceMs` after a change, skip files under a folder named in `ignore` */
  watch: { debounceMs: number; ignore: string[] };
};

/**
 * What a config file default-exports. Nested objects are merged key by key,
 * so `{ paths: { chromium: "google-chrome" } }` keeps the default weasyprint
 * path.
 */
export type UserConfig = Partial<Omit<Config, "paths" | "watch">> & {
  paths?: Partial<Config["paths"]>;
  watch?: Partial<Config["watch"]>;
};

/** A loaded config and the folder everything is relative to. */
export type Project = {
  config: Config;
  /** absolute path of the config file, if there is one */
  configFile?: string;
  /** the config file's folder, or the cwd without a config */
  root: string;
};

/** Config resolved for one document: every path is absolute. */
export type Context = Config & {
  root: string;
  /** this document's folder in cacheDir */
  bundleDir: string;
  /** absolute path of bundleDir/index.html */
  html: string;
  /** base url of the dev server, when there is one; chromium prints from it */
  url?: string;
};
