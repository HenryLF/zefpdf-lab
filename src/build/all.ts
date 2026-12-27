import { Glob } from "bun";
import { availableParallelism } from "node:os";
import { dirname, join, relative, resolve } from "node:path";
import { buildDocument } from "./index";
import { isPdfFile, loadProject } from "./config";
import { prepare, resolveContext } from "./context";
import { commandUsage, parseFlags, toInteger } from "./options";

/** Pdf directory when the config's `output` is a single pdf (or there is no config). */
const defaultPdfDir = "pdf";

/**
 * `build-all [flags]`: build every `index.tsx` under `src/`, at any depth,
 * `--jobs` at a time, into a pdf directory mirroring `src/` up to the
 * document's folder, which ends the pdf's name
 * (`src/a/b/c/index.tsx` -> `pdf/a/b/a_b_c.pdf`). The pdf directory is
 * `--output`, else the config's `output`, else `pdf/` if that is a `.pdf`
 * file. The config's `input` is ignored, everything else applies to all
 * documents.
 */
export async function buildAll(args: string[]) {
  const { flags, positionals } = parseFlags("build-all", args);
  if (positionals.length > 0) throw new Error(`build-all takes no input\n${commandUsage("build-all")}`);

  const jobs = flags.jobs === undefined ? Math.min(4, availableParallelism()) : toInteger("--jobs", flags.jobs, 1, 64);

  const project = await loadProject(flags.config);
  const { root, config } = project;
  const output = flags.output === undefined ? config.output : resolve(flags.output);
  const pdfDir = isPdfFile(output) ? join(root, defaultPdfDir) : output;

  const src = join(root, "src");
  const found = await Array.fromAsync(new Glob("**/index.tsx").scan({ cwd: src, absolute: true }));
  // src/index.tsx has no folder of its own to name its pdf after.
  const inputs = found.filter((input) => dirname(input) != src).sort();
  if (inputs.length == 0) throw new Error(`No src/<doc>/index.tsx found in ${root}`);

  const start = performance.now();
  const failed: string[] = [];
  let next = 0;

  // Each worker takes the next document until none is left. A document prints
  // one block when it is done, so parallel builds never interleave their logs.
  async function worker() {
    for (let input = inputs[next++]; input; input = inputs[next++]) {
      const name = relative(src, dirname(input));
      const began = performance.now();
      try {
        const context = resolveContext(project, { ...flags, input, output: pdfDir });
        await prepare(context, project);
        await buildDocument(context);
        const ms = (performance.now() - began).toFixed(0);
        console.log(`${name}: ${relative(root, context.output)} (${ms}ms)`);
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        console.error(`${name}: failed\n  ${message.split("\n").join("\n  ")}`);
        failed.push(name);
      }
    }
  }

  await Promise.all(Array.from({ length: Math.min(jobs, inputs.length) }, worker));

  const seconds = ((performance.now() - start) / 1000).toFixed(1);
  if (failed.length > 0) {
    throw new Error(`${failed.length} of ${inputs.length} failed in ${seconds}s: ${failed.sort().join(", ")}`);
  }
  console.log(`Built ${inputs.length} documents in ${seconds}s`);
}
