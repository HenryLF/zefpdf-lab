import { $ } from "bun";
import { basename, join } from "node:path";
import { serveBundle } from "./dev";
import type { Context } from "./types";

/** Print `context.html` to `context.output` with the configured engine. */
export async function buildPDF(context: Context) {
  switch (context.engine) {
    case "chromium":
      await chromiumBuild(context);
      break;
    case "weasyprint":
      await weasyprintBuild(context);
      break;
  }
}

async function chromiumBuild(context: Context) {
  // Outside dev mode there is no server yet: start one just for this print.
  const server = context.url ? null : serveBundle(context, 0);
  const url = context.url ?? server!.url.origin;

  // A profile per document, in the cache: chromium instances sharing one
  // profile wait on each other (build-all runs several), and the default
  // profile is the user's own browser's.
  const profile = join(context.cacheDir, ".chromium", basename(context.bundleDir));

  try {
    await run(
      context,
      $`${context.paths.chromium} --headless --no-pdf-header-footer --user-data-dir=${profile} --print-to-pdf=${context.output} ${url}/index.html`,
    );
  } finally {
    await server?.stop(true);
  }
}

async function weasyprintBuild(context: Context) {
  await run(context, $`${context.paths.weasyprint} ${context.html} ${context.output}`);
}

async function run(context: Context, cmd: $.ShellPromise) {
  const out = await cmd.quiet().nothrow();
  if (out.exitCode != 0) {
    throw new Error(`${context.engine} exited with ${out.exitCode}\n${out.stderr.toString()}`);
  }
}
