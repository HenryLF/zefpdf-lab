import { loadProject } from "./config";
import { prepare, resolveContext } from "./context";
import { startDev } from "./dev";
import { buildHTML } from "./html";
import { commandUsage, parseFlags, type Command } from "./options";
import { buildPDF } from "./pdf";
import type { Context } from "./types";

/** Bundle, render and print one document. */
export async function buildDocument(context: Context) {
  await buildHTML(context);
  await buildPDF(context);
}

/** Flags and optional positional input of `build` / `dev`, resolved to a ready context. */
async function contextFromArgs(command: Command, args: string[]) {
  const { flags, positionals } = parseFlags(command, args);
  if (positionals.length > 1 || (positionals[0] && flags.input)) {
    throw new Error(`Give one input, as an argument or with --input\n${commandUsage(command)}`);
  }
  if (positionals[0]) flags.input = positionals[0];

  const project = await loadProject(flags.config);
  const context = resolveContext(project, flags);
  await prepare(context, project);
  return context;
}

/** `build [input] [flags]`: write the document's pdf. */
export async function build(args: string[]) {
  const context = await contextFromArgs("build", args);
  await buildDocument(context);
  console.log(`Wrote ${context.output}`);
}

/**
 * `dev [input] [flags]`: serve the document and rebuild html and pdf on every
 * change. Resolves once the first build is done; the server keeps running.
 */
export async function dev(args: string[]) {
  await startDev(await contextFromArgs("dev", args));
}
