import { Chart } from "zefpdf-lab/ui/Chart";
import { Document } from "zefpdf-lab/ui/Document";
import { DotLine, Options } from "zefpdf-lab/ui/Inputs";
import { LaTeX } from "zefpdf-lab/ui/LaTeX";
import { Flex } from "zefpdf-lab/ui/Layout";
import { LI, OL, UL, toLowerAlpha } from "zefpdf-lab/ui/List";
import { PageBreak } from "zefpdf-lab/ui/Pages";
import { QrCode } from "zefpdf-lab/ui/QRCode";
import { TD, TEntry, THeader, Table } from "zefpdf-lab/ui/Table";
import { H1, H2, H3 } from "zefpdf-lab/ui/Titles";
import "./index.css";

const fruits = [
  { name: "Apples", q1: 3, q2: 4 },
  { name: "Pears", q1: 1, q2: 6 },
  { name: "Plums", q1: 5, q2: 2 },
];

export default function Example() {
  return (
    <Document title="zefpdf-lab components" header="zefpdf-lab 2.0 showcase" lang="en">
      <H1 id="titles">Titles</H1>
      <p>Titles number themselves: I. then 1. then A. Each level restarts below the one above.</p>
      <H2>Default numbering</H2>
      <H3>A third level</H3>
      <H3>Another one</H3>
      <H2 number={5} id="five">number=5: this one is 5., the next 6.</H2>
      <H2>Counts on</H2>
      <H2 marker="§">marker replaces the number</H2>
      <H2 numbering="lower-roman">numbering="lower-roman"</H2>
      <H2 numbering="none">numbering="none"</H2>
      <H2 indent="1cm" margin={4}>
        indent="1cm" margin=4
      </H2>

      <H1>Lists</H1>
      <Flex gap="1cm">
        <OL>
          <LI>OL, default marker</LI>
          <LI>second</LI>
          <LI number={10}>number=10</LI>
          <LI>counts on</LI>
        </OL>
        <OL start={3} marker={(n) => `${toLowerAlpha(n)})`} itemClass="step">
          <LI>start=3, alpha marker, itemClass</LI>
          <LI marker="→">own marker</LI>
          <LI>
            nested:
            <UL indent={20}>
              <LI>UL, indent=20 (px)</LI>
              <LI>second</LI>
            </UL>
          </LI>
        </OL>
      </Flex>

      <H1>Tables</H1>
      <H2>Cells as content</H2>
      <Table headerBg="#eee" headerClass="head">
        <THeader content={["", "Q1", "Q2"]} />
        {fruits.map((f) => (
          <TEntry header={f.name} content={[f.q1, f.q2]} />
        ))}
      </Table>
      <H2>Cells as children</H2>
      <Table borderStyle="dashed" cellPadding={10}>
        <THeader>
          <>Fruit</>
          <>Q1</>
          <>Q2</>
        </THeader>
        <TEntry>
          <>Apples</>
          {3}
          <TD cellBg="#fde">4 (own TD)</TD>
        </TEntry>
        <TEntry>
          <TD colspan={3}>colspan=3</TD>
        </TEntry>
      </Table>

      <H1>Layout</H1>
      <Flex justify="space-between" align="center" gap={10} className="boxes">
        <div>justify</div>
        <div>space-between</div>
        <div>gap=10</div>
      </Flex>
      <Flex wrap gap={5} className="boxes" style={{ width: "6cm" }}>
        {["wrap", "onto", "several", "lines", "when", "narrow"].map((w) => (
          <div>{w}</div>
        ))}
      </Flex>
      <p>
        Inline: <Flex inline gap={4} className="boxes"><div>a</div><div>b</div></Flex> in the text.
      </p>

      <PageBreak />

      <H1>Inputs</H1>
      <p>
        Name: <DotLine width="5cm" /> Date: <DotLine inline />
        Comment: <DotLine inline lineStyle="dashed" />
      </p>
      <DotLine count={3} />
      <Options>
        <>Yes</>
        <>No</>
        <>Maybe</>
      </Options>
      <Options columns={2}>
        <>Two</>
        <>columns</>
        <>of</>
        <>options</>
      </Options>

      <H1>LaTeX</H1>
      <p>
        Inline in a paragraph: <LaTeX>{"E = mc^2"}</LaTeX>, numbers the French way{" "}
        <LaTeX>{"1234567.891 m"}</LaTeX>, or as written <LaTeX noFormatNumber>{"1234567.891"}</LaTeX>, chemistry{" "}
        <LaTeX chemical>{"2H2 + O2 -> 2H2O"}</LaTeX>.
      </p>
      <LaTeX displayMode tex="\int_0^1 x^2\,dx = \frac{1}{3}" />

      <H1>Chart and QR code</H1>
      <Flex gap="1cm" align="center">
        <Chart
          style={{ width: "10cm", height: "auto" }}
          config={{
            type: "bar",
            data: {
              labels: fruits.map((f) => f.name),
              datasets: [
                { label: "Q1", data: fruits.map((f) => f.q1) },
                { label: "Q2", data: fruits.map((f) => f.q2) },
              ],
            },
          }}
        />
        <QrCode href="https://github.com/HenryLF/zefpdf-lab" style={{ width: "3cm", height: "3cm" }} />
      </Flex>
    </Document>
  );
}
