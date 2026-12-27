import { parseArgs } from "node:util";
import type { Config } from "./types";

export type Command = "build" | "dev" | "build-all";

type Option = {
  /** `--flag`, the kebab-case of the key */
  flag: string;
  short?: string;
  /** placeholder shown in the usage */
  value: string;
  commands: Command[];
  description: string;
};

const all: Command[] = ["build", "dev", "build-all"];
const one: Command[] = ["build", "dev"];

/**
 * The one description of the build options. The flags parsed, the usage text
 * and docs/build.md follow this table; `input` to `port` are also the
 * top-level keys of the config file (`Config`).
 */
export const options = {
  config: {
    flag: "config",
    short: "c",
    value: "file",
    commands: all,
    description: "config file (default: zefpdf-lab.config.ts in the current folder)",
  },
  input: {
    flag: "input",
    value: "file.tsx",
    commands: one,
    description: "entry whose default export is the document (also accepted as the first argument)",
  },
  output: {
    flag: "output",
    value: "file.pdf|dir",
    commands: all,
    description:
      "pdf file, or a directory mirroring src/ (src/a/b/c/index.tsx -> <dir>/a/b/a_b_c.pdf); build-all always writes to a directory",
  },
  cacheDir: {
    flag: "cache-dir",
    value: "dir",
    commands: all,
    description: "bundle and index.html of each document, in <dir>/<document>, wiped on every build",
  },
  engine: {
    flag: "engine",
    value: "weasyprint|chromium",
    commands: all,
    description: "pdf engine, must be installed",
  },
  port: {
    flag: "port",
    value: "n",
    commands: ["dev"],
    description: "dev server port",
  },
  jobs: {
    flag: "jobs",
    short: "j",
    value: "n",
    commands: ["build-all"],
    description: "documents built at the same time (default: number of cpus, at most 4)",
  },
} satisfies Record<string, Option>;

export type OptionKey = keyof typeof options;
export type Flags = Partial<Record<OptionKey, string>>;

/** Config keys settable by a flag: a compile error here means the table and `Config` drifted. */
const _configKeys: Record<Exclude<OptionKey, "config" | "jobs">, keyof Config> = {
  input: "input",
  output: "output",
  cacheDir: "cacheDir",
  engine: "engine",
  port: "port",
};

/** Flags of 1.x, with what to use instead. */
const removedFlags: Record<string, string> = {
  "--out": "--output",
  "--outdir": "--cache-dir",
  "--dev": "the dev command (zefpdf-lab dev)",
};

function entries(command: Command) {
  return (Object.entries(options) as [OptionKey, Option][]).filter(([, o]) => o.commands.includes(command));
}

/** Parse the flags `command` accepts; anything else is an error. */
export function parseFlags(command: Command, args: string[]) {
  for (const arg of args) {
    const replacement = removedFlags[arg.split("=")[0]!];
    if (replacement) throw new Error(`${arg.split("=")[0]} was removed in 2.0, use ${replacement}`);
  }

  const { values, positionals } = parseArgs({
    args,
    options: Object.fromEntries(
      entries(command).map(([, o]) => [o.flag, { type: "string" as const, ...(o.short ? { short: o.short } : {}) }]),
    ),
    allowPositionals: true,
  });

  const flags: Flags = {};
  for (const [key, o] of entries(command)) {
    const value = (values as Record<string, string | undefined>)[o.flag];
    if (value !== undefined) flags[key] = value;
  }
  return { flags, positionals };
}

/** `--port`, `--jobs`: a whole number in range, or an error naming the option. */
export function toInteger(name: string, value: unknown, min: number, max: number) {
  const n = typeof value == "number" ? value : typeof value == "string" && value.trim() != "" ? Number(value) : NaN;
  if (!Number.isInteger(n) || n < min || n > max) {
    throw new Error(`${name} must be a whole number between ${min} and ${max}, got ${JSON.stringify(value)}`);
  }
  return n;
}

const positional: Partial<Record<Command, string>> = { build: "[input.tsx]", dev: "[input.tsx]" };

/** `zefpdf-lab build [input.tsx] [--config file] ...`, wrapped. */
export function commandUsage(command: Command) {
  const head = `zefpdf-lab ${command}`;
  const parts = [positional[command], ...entries(command).map(([, o]) => `[--${o.flag} ${o.value}]`)].filter(
    (p): p is string => !!p,
  );
  const lines = [head];
  for (const part of parts) {
    const last = lines[lines.length - 1]!;
    if (last.length + part.length + 1 > 78) lines.push(" ".repeat(head.length) + " " + part);
    else lines[lines.length - 1] = `${last} ${part}`;
  }
  return lines.join("\n");
}

/** One line per option: flag, description, commands taking it. */
export function optionsUsage() {
  const rows = (Object.values(options) as Option[]).map((o) => ({
    left: `${o.short ? `-${o.short}, ` : ""}--${o.flag} <${o.value}>`,
    o,
  }));
  const width = Math.max(...rows.map((r) => r.left.length));
  return rows
    .map(({ left, o }) => {
      const where = o.commands.length == all.length ? "" : ` (${o.commands.join(", ")})`;
      return `  ${left.padEnd(width)}  ${o.description}${where}`;
    })
    .join("\n");
}
