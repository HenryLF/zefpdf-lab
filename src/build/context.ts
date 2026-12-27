import { mkdir } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { configNames, documentId, isPdfFile, mirroredPdf, toEngine } from "./config";
import { toInteger, type Flags } from "./options";
import type { Context, Project } from "./types";

/**
 * Settings of one document: the project's config with the CLI flags over it.
 * Paths given as flags are relative to `cwd`; the config's are already
 * absolute. `output` becomes the pdf file itself, also when it was a directory.
 */
export function resolveContext(project: Project, flags: Flags = {}, cwd = process.cwd()): Context {
  const { config, root } = project;
  const at = (flag: string | undefined, fallback: string) => (flag === undefined ? fallback : resolve(cwd, flag));

  const input = at(flags.input, config.input);
  const output = at(flags.output, config.output);
  const cacheDir = at(flags.cacheDir, config.cacheDir);
  const bundleDir = join(cacheDir, documentId(input, root));

  return {
    ...config,
    input,
    output: isPdfFile(output) ? output : mirroredPdf(output, input, root),
    cacheDir,
    engine: flags.engine === undefined ? config.engine : toEngine(flags.engine, ""),
    port: flags.port === undefined ? config.port : toInteger("--port", flags.port, 0, 65535),
    root,
    bundleDir,
    html: join(bundleDir, "index.html"),
  };
}

/**
 * Fail early, with what to change, on what would otherwise fail deep in the
 * bundler or the engine: a missing input, a missing engine binary. Also
 * creates the pdf's folder, which the engines do not.
 */
export async function prepare(context: Context, project: Project) {
  if (!(await Bun.file(context.input).exists())) {
    const hint = project.configFile
      ? ` (config: ${project.configFile})`
      : ` (no ${configNames[0]} in ${project.root}: pass --config or an input file)`;
    throw new Error(`Input not found: ${context.input}${hint}`);
  }

  const binary = context.paths[context.engine];
  if (!Bun.which(binary)) {
    throw new Error(
      `${context.engine} not found ("${binary}"): install it, set paths.${context.engine} in the config, ` +
        `or pick the other engine with --engine`,
    );
  }

  await mkdir(dirname(context.output), { recursive: true });
}
