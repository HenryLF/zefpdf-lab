import { watch } from "node:fs";
import { join, relative, sep } from "node:path";
import { buildHTML } from "./html";
import { buildPDF } from "./pdf";
import type { Context } from "./types";

const reloadScript = `<script>
new WebSocket("ws://" + location.host + "/__reload").onmessage = () => location.reload();
</script>`;

const noStore = { "Cache-Control": "no-store" };

/** Serve a file of the document's bundle, refusing anything that escapes its folder. */
async function fromBundle(context: Context, pathname: string) {
  const path = join(context.bundleDir, decodeURIComponent(pathname));
  if (!path.startsWith(context.bundleDir + sep)) return new Response("Forbidden", { status: 403 });

  const file = Bun.file(path);
  if (!(await file.exists())) return new Response("Not found", { status: 404 });
  return new Response(file, { headers: noStore });
}

/** Static server over the bundle; `/index.html` is the raw page chromium prints. */
export function serveBundle(context: Context, port: number) {
  return Bun.serve({
    port,
    fetch: (req) => fromBundle(context, new URL(req.url).pathname),
  });
}

/**
 * Serve the document on `context.port` and rebuild on every change in the
 * project: `/` is the preview (live reload), `/pdf` the pdf. The pdf file is
 * reprinted on every change of the page, never on demand, so a pdf viewer
 * watching the file follows along.
 */
export async function startDev(context: Context) {
  const server = Bun.serve({
    port: context.port,
    routes: {
      // The preview gets the live-reload script; `/index.html` stays untouched for printing.
      "/": async () => {
        const html = await Bun.file(context.html).text();
        return new Response(html.replace("</body>", `${reloadScript}</body>`), {
          headers: { ...noStore, "Content-Type": "text/html" },
        });
      },
      "/pdf": async () => {
        const pdf = Bun.file(context.output);
        if (!(await pdf.exists())) return new Response("No pdf yet: the build failed or is running", { status: 404 });
        return new Response(pdf, { headers: noStore });
      },
      "/__reload": (req, server) =>
        server.upgrade(req) ? undefined : new Response("Upgrade failed", { status: 400 }),
    },
    fetch: (req) => fromBundle(context, new URL(req.url).pathname),
    websocket: {
      open: (ws) => {
        ws.subscribe("reload");
      },
      message: () => {},
    },
  });

  context.url = server.url.origin;
  console.log(`Serving ${context.url} (pdf: ${context.url}/pdf, ${relative(process.cwd(), context.output)})`);

  let running = false;
  let dirty = false;
  // Page of the last successful pdf build. Asset and css names are content
  // hashed, so an identical page means an identical pdf.
  let printed: string | undefined;

  async function rebuild() {
    if (running) {
      dirty = true;
      return;
    }
    running = true;
    try {
      do {
        dirty = false;
        const html = await step("html", () => buildHTML(context));
        if (html == printed) {
          console.log("  html unchanged, pdf skipped");
          continue;
        }
        server.publish("reload", "reload");
        await step(context.engine, () => buildPDF(context));
        printed = html;
      } while (dirty);
    } catch (err) {
      console.error(err instanceof Error ? err.message : err);
    } finally {
      running = false;
    }
  }

  await rebuild();

  // The whole project, not just the input folder: documents import shared
  // components and styles from elsewhere in it.
  const dir = context.root;
  let timer: Timer | undefined;
  watch(dir, { recursive: true }, (_, file) => {
    if (!file) return;
    const abs = join(dir, file);
    const ignored =
      abs == context.output ||
      // Pdfs of other documents (build-all) are outputs, never sources.
      abs.endsWith(".pdf") ||
      abs.startsWith(context.cacheDir + sep) ||
      file.split(sep).some((part) => context.watch.ignore.includes(part));
    if (ignored) return;

    clearTimeout(timer);
    timer = setTimeout(() => {
      console.log(`Changed ${relative(dir, abs)}`);
      rebuild();
    }, context.watch.debounceMs);
  });
}

async function step<T>(name: string, fn: () => Promise<T>) {
  const start = performance.now();
  const result = await fn();
  console.log(`  ${name} ${(performance.now() - start).toFixed(0)}ms`);
  return result;
}
