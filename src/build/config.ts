import { basename, dirname, extname, isAbsolute, join, relative, resolve, sep } from "node:path";
import { toInteger } from "./options";
import type { Config, PdfEngine, Project, UserConfig } from "./types";

export const defaults: Config = {
  input: "./src/index.tsx",
  output: "output.pdf",
  cacheDir: "./dist",
  engine: "weasyprint",
  port: 3000,
  paths: {
    weasyprint: "weasyprint",
    chromium: "chromium",
  },
  watch: {
    debounceMs: 100,
    ignore: ["node_modules", "dist", ".git"],
  },
};

/** Config keys of 1.x, with what to do instead. */
const removedKeys: Record<string, string> = {
  outdir: 'was renamed "cacheDir"',
  dev: "was removed: run `zefpdf-lab dev`",
};

/** Looked up in the cwd when no `--config` is given. */
export const configNames = ["zefpdf-lab.config.ts", "zefpdf-lab.config.js", "zefpdf-lab.config.json"];

export async function findConfig(dir: string) {
  for (const name of configNames) {
    const path = resolve(dir, name);
    if (await Bun.file(path).exists()) return path;
  }
}

/** An `output` ending in `.pdf` is a file; anything else is a directory mirroring `src/`. */
export function isPdfFile(output: string) {
  return output.toLowerCase().endsWith(".pdf");
}

/** Folder of `input` relative to `<root>/src`, or undefined when it is not strictly inside it. */
function folderInSrc(input: string, root: string) {
  const rel = relative(join(root, "src"), dirname(input));
  return rel != "" && !rel.startsWith("..") && !isAbsolute(rel) ? rel : undefined;
}

/**
 * Pdf of `input` inside the directory `dir`, mirroring `src/` except for the
 * document's own folder, which is not a directory but ends the pdf's name,
 * itself the full path: `src/a/b/c/index.tsx` -> `<dir>/a/b/a_b_c.pdf`. An
 * input that is not in a folder under `src/` (e.g. `src/index.tsx`) is named
 * after its file instead, directly in `dir`.
 */
export function mirroredPdf(dir: string, input: string, root: string) {
  const rel = folderInSrc(input, root);
  if (!rel) return join(dir, `${basename(input, extname(input))}.pdf`);
  return join(dir, dirname(rel), `${rel.split(sep).join("_")}.pdf`);
}

/**
 * Name of a document's folder in cacheDir, flat so that wiping one never wipes
 * another: `src/a/b/index.tsx` -> `a__b`, `src/index.tsx` -> `_root`, and an
 * input outside `src/` its path from the root (`drafts/x.tsx` -> `_drafts__x`).
 */
export function documentId(input: string, root: string) {
  const rel = folderInSrc(input, root);
  if (rel) return rel.split(sep).join("__");
  if (dirname(input) == join(root, "src") && basename(input) == "index.tsx") return "_root";
  const path = relative(root, input).slice(0, -extname(input).length);
  return "_" + path.split(sep).join("__").replace(/[^\w.-]/g, "_");
}

export const engines: PdfEngine[] = ["weasyprint", "chromium"];

export function toEngine(value: unknown, where: string): PdfEngine {
  if (typeof value == "string" && (engines as string[]).includes(value)) return value as PdfEngine;
  throw new Error(`Unknown engine ${JSON.stringify(value)}${where}, expected one of: ${engines.join(", ")}`);
}

/** Typed identity, so a config file gets completion: `export default defineConfig({...})`. */
export function defineConfig(config: UserConfig) {
  return config;
}

/** Reject removed, unknown and mistyped keys, naming the file. */
function validate(user: UserConfig, file: string) {
  const problems: string[] = [];
  for (const key of Object.keys(user)) {
    if (removedKeys[key]) problems.push(`"${key}" ${removedKeys[key]}`);
    else if (!(key in defaults)) problems.push(`unknown key "${key}" (known: ${Object.keys(defaults).join(", ")})`);
  }
  for (const key of ["input", "output", "cacheDir"] as const) {
    if (user[key] !== undefined && typeof user[key] != "string") problems.push(`"${key}" must be a string`);
  }
  for (const group of ["paths", "watch"] as const) {
    const known = Object.keys(defaults[group]);
    for (const key of Object.keys(user[group] ?? {})) {
      if (!known.includes(key)) problems.push(`unknown key "${group}.${key}" (known: ${known.join(", ")})`);
    }
  }
  if (problems.length > 0) throw new Error(`Invalid config ${file}:\n  ${problems.join("\n  ")}`);
}

/**
 * Load a config file (.ts, .js or .json with a default export) and merge it
 * over the defaults. `input`, `output` and `cacheDir` come back absolute,
 * resolved against the file's own folder, so the file works from any cwd.
 */
export async function loadConfig(path: string): Promise<Config> {
  const file = resolve(path);
  if (!(await Bun.file(file).exists())) {
    throw new Error(`Config file not found: ${file}`);
  }

  const mod = await import(file);
  const user: UserConfig = mod.default ?? mod;
  validate(user, file);

  const dir = dirname(file);
  const at = (p: string | undefined, fallback: string) => resolve(dir, p ?? fallback);

  return {
    ...defaults,
    ...user,
    paths: { ...defaults.paths, ...user.paths },
    watch: { ...defaults.watch, ...user.watch },
    input: at(user.input, defaults.input),
    output: at(user.output, defaults.output),
    cacheDir: at(user.cacheDir, defaults.cacheDir),
    engine: toEngine(user.engine ?? defaults.engine, ` in ${file}`),
    port: toInteger(`"port" in ${file}`, user.port ?? defaults.port, 0, 65535),
  };
}

/**
 * The config to run with: `configFlag` (relative to `cwd`) if given, else the
 * config found in `cwd`, else the defaults. The project root is the config
 * file's folder, so a config works the same from any cwd.
 */
export async function loadProject(configFlag: string | undefined, cwd = process.cwd()): Promise<Project> {
  const configFile = configFlag ? resolve(cwd, configFlag) : await findConfig(cwd);
  if (configFile) return { config: await loadConfig(configFile), configFile, root: dirname(configFile) };

  const at = (p: string) => resolve(cwd, p);
  return {
    config: { ...defaults, input: at(defaults.input), output: at(defaults.output), cacheDir: at(defaults.cacheDir) },
    root: cwd,
  };
}
