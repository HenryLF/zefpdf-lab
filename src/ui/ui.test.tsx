import { describe, expect, test } from "bun:test";
import type { VNode } from "preact";
import { renderToString } from "preact-render-to-string";
import { Chart } from "./Chart";
import { Document } from "./Document";
import { DotLine, Options } from "./Inputs";
import { LaTeX } from "./LaTeX";
import { Flex } from "./Layout";
import { LI, OL, UL } from "./List";
import { Page, PageBreak } from "./Pages";
import { QrCode } from "./QRCode";
import { TD, TEntry, TH, THeader, Table } from "./Table";
import { H1, H2, H6 } from "./Titles";
import { cssString, cx, mergeStyle, size } from "./utils";

// Attribute quotes are unescaped, so expectations read like the css.
const html = (node: VNode) => renderToString(node).replaceAll("&quot;", "'");
const markers = (s: string) => [...s.matchAll(/data-marker="([^"]*)"/g)].map((m) => m[1]);

describe("utils", () => {
  test("cx keeps non-empty strings", () => {
    expect(cx("a", undefined, "", false, "b")).toBe("a b");
  });

  test("size: a bare number is px", () => {
    expect(size(5)).toBe("5px");
    expect(size(0)).toBe("0");
    expect(size("2mm")).toBe("2mm");
    expect(size(undefined)).toBeUndefined();
  });

  test("mergeStyle: the user's style wins, in both forms", () => {
    expect(mergeStyle({ color: "red" }, { color: "blue", gap: 1 })).toEqual({ color: "red", gap: 1 });
    expect(mergeStyle("color:red", { color: "blue", gap: 1, "--x": 2 })).toBe("color:blue;gap:1px;--x:2;color:red");
    expect(mergeStyle(undefined, { gap: undefined })).toEqual({ gap: undefined });
  });

  test("cssString escapes", () => {
    expect(cssString('a "b" \\')).toBe('"a \\"b\\" \\\\"');
    expect(cssString("")).toBeUndefined();
  });
});

describe("every component forwards html attributes, className and style to its root", () => {
  const cases: [string, VNode][] = [
    ["H1", <H1 id="x" className="mine" style="color:red" />],
    ["OL", <OL id="x" className="mine" style="color:red" />],
    ["UL", <UL id="x" className="mine" style="color:red" />],
    ["LI", <UL><LI id="x" className="mine" style="color:red" /></UL>],
    ["Table", <Table id="x" className="mine" style="color:red" />],
    ["THeader", <THeader id="x" className="mine" style="color:red" content={[]} />],
    ["TEntry", <TEntry id="x" className="mine" style="color:red" content={[]} />],
    ["TD", <TD id="x" className="mine" style="color:red" />],
    ["TH", <TH id="x" className="mine" style="color:red" />],
    ["Flex", <Flex id="x" className="mine" style="color:red" />],
    ["Page", <Page id="x" className="mine" style="color:red" />],
    ["PageBreak", <PageBreak id="x" className="mine" style="color:red" />],
    ["DotLine", <DotLine id="x" className="mine" style="color:red" />],
    ["Options", <Options id="x" className="mine" style="color:red" />],
    ["LaTeX", <LaTeX id="x" className="mine" style="color:red" tex="x" />],
    ["QrCode", <QrCode id="x" className="mine" style="color:red" href="x" />],
    ["Document", <Document id="x" className="mine" style="color:red" />],
  ];
  for (const [name, node] of cases) {
    test(name, () => {
      const out = html(node);
      const root = out.match(/<[a-z0-9]+ [^>]*id="x"[^>]*>/)?.[0] ?? "";
      expect(root).toMatch(/class="([^"]* )?mine"/);
      expect(root).toMatch(/style="[^"]*color:\s?red/);
    });
  }
});

describe("Titles", () => {
  test("number sets the counter and restarts the lower levels", () => {
    expect(html(<H2 number={0}>t</H2>)).toContain(
      "counter-set:count-h2 0 count-h3 0 count-h4 0 count-h5 0 count-h6 0;counter-increment:none",
    );
    expect(html(<H6 number={3}>t</H6>)).toContain("counter-set:count-h6 3;");
    expect(html(<H1>t</H1>)).toBe('<h1 class="htitle title--h1">t</h1>');
  });

  test("sizes in css variables get a unit", () => {
    expect(html(<H1 indent={5} margin="1cm" />)).toContain("--title--h1--indent:5px;--title--margin:1cm;");
  });

  test("numbering and marker", () => {
    expect(html(<H2 numbering="lower-roman" />)).toContain("--title--h2--marker:counter(count-h2, lower-roman) '.'");
    expect(html(<H2 numbering="none" />)).toContain("--title--h2--marker:none");
    expect(html(<H2 marker="§" />)).toContain('data-marker="§"');
  });
});

describe("1.x props", () => {
  test("count stops the build, naming its replacement", () => {
    const old = { count: 4 } as object;
    expect(() => html(<H2 {...old} />)).toThrow('<H2>: the "count" prop was renamed in 2.0, use number');
    expect(() => html(<OL {...old} />)).toThrow("use start (the number of the first item: count + 1)");
    expect(() => html(<OL><LI {...old} /></OL>)).toThrow("<LI>");
    expect(html(<DotLine count={2} />).match(/dotline--block/g)).toHaveLength(2);
  });
});

describe("Document", () => {
  test("header defaults to the title and can be removed", () => {
    expect(html(<Document title="T" />)).toContain("--document-title:'T'");
    expect(html(<Document title="T" header="H" />)).toContain("--document-title:'H'");
    const none = html(<Document title="T" header={false} />);
    expect(none).not.toContain("--document-title");
    expect(none).toContain("<title>T</title>");
  });

  test("numbering per level", () => {
    const out = html(<Document numbering={["decimal", undefined, "none"]} />);
    expect(out).toContain("--title--h1--marker:counter(count-h1, decimal) '.'");
    expect(out).not.toContain("--title--h2--marker");
    expect(out).toContain("--title--h3--marker:none");
  });
});

describe("nested numbering", () => {
  test("each level shows the levels above it, without a final dot", () => {
    const out = html(<Document nestedNumbering numbering={["upper-roman", "decimal", "lower-alpha"]} />);
    expect(out).toContain("--title--h1--marker:counter(count-h1, upper-roman);");
    expect(out).toContain("--title--h2--marker:counter(count-h1, upper-roman) '.' counter(count-h2, decimal);");
    expect(out).toContain(
      "--title--h3--marker:counter(count-h1, upper-roman) '.' counter(count-h2, decimal) '.' counter(count-h3, lower-alpha);",
    );
  });

  test("levels not given keep their default style, none is skipped", () => {
    const out = html(<Document nestedNumbering numbering={["none"]} />);
    expect(out).toContain("--title--h1--marker:none;");
    expect(out).toContain("--title--h2--marker:counter(count-h2, decimal);");
    expect(out).toContain("--title--h3--marker:counter(count-h2, decimal) '.' counter(count-h3, upper-alpha);");
  });
});

describe("List", () => {
  test("OL counts from start, LI number moves the count", () => {
    const out = html(
      <OL start={3}>
        <LI />
        <LI number={10} />
        <LI />
        <LI number={0} />
      </OL>,
    );
    expect(markers(out)).toEqual(["3.", "10.", "11.", "0."]);
    expect(markers(html(<OL><LI /><LI /></OL>))).toEqual(["1.", "2."]);
  });

  test("markers, itemClass and nesting", () => {
    const out = html(
      <UL marker={(n) => `(${n})`} itemClass="it">
        <LI />
        <LI marker="*" className="own">
          <UL>
            <LI />
          </UL>
        </LI>
      </UL>,
    );
    expect(markers(out)).toEqual(["(1)", "*", "•"]);
    expect(out).toContain('class="list--item it"');
    expect(out).toContain('class="list--item it own"');
    expect(out).toContain('class="list--item"');
  });

  test("indent as a number is px", () => {
    expect(html(<OL indent={5} markerSpacing={2} />)).toContain("--list--indent:5px;--list--marker-spacing:2px;");
  });
});

describe("Table", () => {
  test("leading THeader rows go in thead, the rest in tbody", () => {
    const out = html(
      <Table>
        <THeader content={["a"]} />
        <TEntry content={[1]} />
        <THeader content={["b"]} />
      </Table>,
    );
    expect(out).toMatch(/<thead><tr[^>]*><th[^>]*>a<\/th><\/tr><\/thead><tbody><tr[^>]*><td[^>]*>1<\/td><\/tr><tr/);
    expect(html(<Table><TEntry content={[1]} /></Table>)).not.toContain("<thead>");
  });

  test("children and content give the same cells", () => {
    const viaContent = html(<TEntry header="h" content={["a", 0, <TD colspan={2}>x</TD>]} />);
    const viaChildren = html(
      <TEntry header="h">
        <>a</>
        {0}
        <TD colspan={2}>x</TD>
      </TEntry>,
    );
    expect(viaChildren).toBe(viaContent);
    expect(viaContent).toContain('<th class="table--header" scope="row">h</th>');
    expect(viaContent).toContain('<td class="table--cell">0</td>');
    expect(viaContent).toContain('<td class="table--cell" colspan="2">x</td>');
  });

  test("header={0} is a header, headerClass/cellClass reach generated cells only", () => {
    const out = html(
      <Table headerClass="hc" cellClass="cc">
        <TEntry header={0} content={["a", <TD>b</TD>]} />
      </Table>,
    );
    expect(out).toContain('<th class="table--header hc" scope="row">0</th>');
    expect(out).toContain('<td class="table--cell cc">a</td>');
    expect(out).toContain('<td class="table--cell">b</td>');
  });

  test("styling props become css variables, not attributes", () => {
    const out = html(<TD cellBg="red" cellPadding={4} borderWidth={2} />);
    expect(out).toBe(
      '<td class="table--cell" style="--table--cell-color:red;--table--cell-padding:4px;--table--border-width:2px;"></td>',
    );
  });
});

describe("Flex", () => {
  test("props map to valid css", () => {
    expect(html(<Flex />)).toBe('<div class="flexbox" style="display:flex;flex-wrap:nowrap;"></div>');
    expect(html(<Flex wrap dir="column" gap={4} />)).toContain("gap:4px;flex-direction:column;flex-wrap:wrap;");
    expect(html(<Flex inline />)).toMatch(/^<span class="flexbox" style="display:inline-flex;/);
  });

  test("style overrides", () => {
    expect(html(<Flex style={{ flexWrap: "wrap" }} />)).toContain("flex-wrap:wrap;");
  });
});

describe("Inputs", () => {
  test("DotLine modes and count", () => {
    expect(html(<DotLine count={3} />).match(/dotline--block/g)).toHaveLength(3);
    expect(html(<DotLine inline />)).toContain("dotline--fill");
    expect(html(<DotLine width="5cm" lineHeight={20} />)).toContain("--dotline--lineheight:20px;width:5cm;");
  });

  test("Options: one item per child, one column each by default", () => {
    const out = html(
      <Options>
        <>a</>
        <>b</>
      </Options>,
    );
    expect(markers(out)).toEqual(["▢", "▢"]);
    expect(out).toContain("column-count:2");
  });
});

describe("LaTeX", () => {
  test("renders a span, from children or tex", () => {
    const out = html(<LaTeX>{"x^2"}</LaTeX>);
    expect(out).toMatch(/^<span class="latex"><span class="katex">/);
    expect(html(<LaTeX tex="x^2" />)).toBe(out);
  });

  test("number formatting can be turned off", () => {
    expect(html(<LaTeX>{"1234.5"}</LaTeX>)).not.toBe(html(<LaTeX noFormatNumber>{"1234.5"}</LaTeX>));
    expect(html(<LaTeX displayMode tex="x" />)).toContain("katex-display");
    expect(html(<LaTeX chemical tex="H2O" />)).toContain("katex");
  });
});

describe("images", () => {
  test("Chart draws scale x the size", () => {
    const config = { type: "bar" as const, data: { labels: ["a"], datasets: [{ data: [1] }] } };
    const png = (out: string) => Buffer.from(out.match(/base64,([^"]+)/)![1]!, "base64");
    const width = (out: string) => png(out).readUInt32BE(16);
    expect(width(html(<Chart config={config} width={100} height={50} />))).toBe(200);
    expect(width(html(<Chart config={config} width={100} height={50} scale={1} />))).toBe(100);
    expect(html(<Chart config={config} width={100} height={50} />)).toContain('width="100" height="50"');
  });

  test("QrCode", () => {
    expect(html(<QrCode href="https://example.com" size={80} />)).toMatch(/^<img src="data:image[^"]+" height="80" width="80"/);
  });
});
