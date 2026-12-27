import { describe, expect, test } from "bun:test";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { defaults, documentId, loadConfig, loadProject, mirroredPdf } from "./config";
import { resolveContext } from "./context";
import { commandUsage, options, parseFlags, toInteger } from "./options";

const root = "/project";

async function withConfig<T>(source: string, run: (file: string, dir: string) => Promise<T>) {
  const dir = await mkdtemp(join(tmpdir(), "zefpdf-lab-test-"));
  const file = join(dir, "zefpdf-lab.config.ts");
  await Bun.write(file, source);
  try {
    return await run(file, dir);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}

describe("output layout", () => {
  test("pdf mirrors src/, the document's folder ending its name", () => {
    expect(mirroredPdf("/out", "/project/src/a/b/c/index.tsx", root)).toBe("/out/a/b/a_b_c.pdf");
    expect(mirroredPdf("/out", "/project/src/a/index.tsx", root)).toBe("/out/a.pdf");
  });

  test("an input not in a folder under src/ is named after its file", () => {
    expect(mirroredPdf("/out", "/project/src/index.tsx", root)).toBe("/out/index.pdf");
    expect(mirroredPdf("/out", "/elsewhere/doc.tsx", root)).toBe("/out/doc.pdf");
  });

  test("every document has its own flat cache folder", () => {
    expect(documentId("/project/src/a/b/index.tsx", root)).toBe("a__b");
    expect(documentId("/project/src/index.tsx", root)).toBe("_root");
    expect(documentId("/project/drafts/x.tsx", root)).toBe("_drafts__x");
  });
});

describe("flags", () => {
  test("each command only takes its own flags", () => {
    expect(parseFlags("dev", ["--port", "4000", "doc.tsx"])).toEqual({
      flags: { port: "4000" },
      positionals: ["doc.tsx"],
    });
    expect(() => parseFlags("build", ["--port", "4000"])).toThrow();
    expect(() => parseFlags("build", ["--jobs", "2"])).toThrow();
    expect(parseFlags("build-all", ["-j", "2", "--cache-dir", "x"]).flags).toEqual({ jobs: "2", cacheDir: "x" });
  });

  test("1.x flags name their replacement", () => {
    expect(() => parseFlags("build", ["--out", "a.pdf"])).toThrow("--output");
    expect(() => parseFlags("build", ["--outdir=dist"])).toThrow("--cache-dir");
    expect(() => parseFlags("build", ["--dev"])).toThrow("dev command");
  });

  test("the usage lists every flag of the command", () => {
    for (const command of ["build", "dev", "build-all"] as const) {
      const usage = commandUsage(command);
      for (const option of Object.values(options)) {
        expect(usage.includes(`--${option.flag} `)).toBe((option.commands as string[]).includes(command));
      }
    }
  });

  test("whole numbers only", () => {
    expect(toInteger("--port", "3000", 0, 65535)).toBe(3000);
    for (const bad of ["abc", "", "1.5", "-1", "70000"]) {
      expect(() => toInteger("--port", bad, 0, 65535)).toThrow("--port");
    }
  });
});

describe("config", () => {
  test("merged over the defaults, paths resolved against the file", () =>
    withConfig(`export default { input: "src/a/index.tsx", output: "pdf", paths: { chromium: "chrome" } };`, async (file, dir) => {
      const config = await loadConfig(file);
      expect(config.input).toBe(join(dir, "src/a/index.tsx"));
      expect(config.output).toBe(join(dir, "pdf"));
      expect(config.cacheDir).toBe(join(dir, "dist"));
      expect(config.paths).toEqual({ weasyprint: "weasyprint", chromium: "chrome" });
      expect(config.engine).toBe(defaults.engine);
    }));

  test("1.x keys name their replacement", () =>
    withConfig(`export default { outdir: "dist", dev: true };`, async (file) => {
      const error = await loadConfig(file).catch((e: Error) => e.message);
      expect(error).toContain('"outdir" was renamed "cacheDir"');
      expect(error).toContain('"dev" was removed');
    }));

  test("unknown keys, engines and ports are rejected", async () => {
    const cases = [
      [`{ ouput: "x.pdf" }`, 'unknown key "ouput"'],
      [`{ paths: { chrome: "x" } }`, 'unknown key "paths.chrome"'],
      [`{ engine: "latex" }`, "Unknown engine"],
      [`{ port: "abc" }`, '"port"'],
    ] as const;
    for (const [source, message] of cases) {
      const error = await withConfig(`export default ${source};`, (file) => loadConfig(file).catch((e: Error) => e.message));
      expect(error).toContain(message);
    }
  });

  test("the project root is the config's folder, flags are relative to the cwd", () =>
    withConfig(`export default { input: "src/a/index.tsx", output: "pdf" };`, async (file, dir) => {
      const project = await loadProject(file, "/somewhere/else");
      expect(project.root).toBe(dir);

      const fromConfig = resolveContext(project, {}, "/cwd");
      expect(fromConfig.output).toBe(join(dir, "pdf/a.pdf"));
      expect(fromConfig.bundleDir).toBe(join(dir, "dist/a"));
      expect(fromConfig.html).toBe(join(dir, "dist/a/index.html"));

      const flagged = resolveContext(project, { output: "x.pdf", cacheDir: "cache", engine: "chromium", port: "8080" }, "/cwd");
      expect(flagged.output).toBe("/cwd/x.pdf");
      expect(flagged.bundleDir).toBe("/cwd/cache/a");
      expect(flagged.engine).toBe("chromium");
      expect(flagged.port).toBe(8080);
      expect(() => resolveContext(project, { engine: "latex" })).toThrow("Unknown engine");
    }));

  test("without a config, the defaults apply from the cwd", async () => {
    const project = await loadProject(undefined, "/nowhere");
    expect(project.configFile).toBeUndefined();
    expect(project.config.input).toBe("/nowhere/src/index.tsx");
    expect(resolveContext(project).bundleDir).toBe("/nowhere/dist/_root");
  });
});
