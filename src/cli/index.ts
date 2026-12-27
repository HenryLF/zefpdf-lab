#!/usr/bin/env bun
import { resolve } from "node:path";
import { assets } from "../assets";
import { build, dev } from "../build";
import { buildAll } from "../build/all";
import { commandUsage, optionsUsage } from "../build/options";
import { create } from "../create";
import { update } from "./update";

const usage = `Usage:
  ${commandUsage("build").split("\n").join("\n  ")}
      write the pdf of one document
  ${commandUsage("dev").split("\n").join("\n  ")}
      serve it, rebuild html and pdf on every change
  ${commandUsage("build-all").split("\n").join("\n  ")}
      build every src/<doc>/index.tsx
  zefpdf-lab assets [dir] [--output file]
      barrel of every image in dir (default assets)
  zefpdf-lab create <dir> [--type single|multi]
      scaffold a new project (asks the type)
  zefpdf-lab update
      install the latest main
  zefpdf-lab --version

Build options (flags override the config file, whose keys have the same names):
${optionsUsage()}`;

const commands: Record<string, (args: string[]) => Promise<void>> = {
  build,
  dev,
  "build-all": buildAll,
  assets,
  create,
  update,
};

const [name, ...args] = Bun.argv.slice(2);

if (!name || name == "help" || name == "--help" || name == "-h") {
  console.log(usage);
  process.exit(name ? 0 : 1);
}

if (name == "--version" || name == "-v" || name == "version") {
  const pkg = await Bun.file(resolve(import.meta.dir, "../../package.json")).json();
  console.log(pkg.version);
  process.exit(0);
}

const command = commands[name];
if (!command) {
  console.error(`Unknown command "${name}"\n\n${usage}`);
  process.exit(1);
}

try {
  await command(args);
} catch (err) {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
}
