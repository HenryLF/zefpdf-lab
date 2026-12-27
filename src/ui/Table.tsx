import { createContext, toChildArray, type ComponentChild, type ComponentChildren, type VNode } from "preact";
import "./Table.css";
import { cx, mergeStyle, size, type ComponentProps, type Size } from "./utils";

/**
 * Styling props shared by `Table`, its rows and its cells. Set on the table
 * they apply to every cell; a row or a cell overrides them for itself.
 */
export interface TableStyleProps {
  /** Background of `<td>` cells. */
  cellBg?: string;
  /** Background of `<th>` cells. */
  headerBg?: string;
  /** Padding of the cells. Default 5px. */
  cellPadding?: Size;
  /** Width of the lines between rows and between columns. Default 1px. */
  borderWidth?: Size;
  /** Default black. */
  borderColor?: string;
  /** Default `"solid"`; `"none"` removes the lines. */
  borderStyle?: "dotted" | "dashed" | "solid" | "double" | "groove" | "ridge" | "inset" | "outset" | "none";
}

/** Split a component's props into its table styling, as css variables over `style`, and the rest. */
function tableStyle<P extends TableStyleProps & { style?: ComponentProps["style"] }>({
  cellBg,
  headerBg,
  cellPadding,
  borderWidth,
  borderColor,
  borderStyle,
  style,
  ...rest
}: P) {
  return {
    style: mergeStyle(style, {
      "--table--cell-color": cellBg,
      "--table--header-color": headerBg,
      "--table--cell-padding": size(cellPadding),
      "--table--border-color": borderColor,
      "--table--border-width": size(borderWidth),
      "--table--border-style": borderStyle,
    }),
    rest,
  };
}

export type TableProps = ComponentProps<
  "table",
  TableStyleProps & {
    /** Class added to the `<th>` cells that `THeader`/`TEntry` generate. */
    headerClass?: string;
    /** Class added to the `<td>` cells that `TEntry` generates. */
    cellClass?: string;
  }
>;

type TableContextType = { headerClass?: string; cellClass?: string };

export const TableContext = createContext<TableContextType>({});

function isA(child: ComponentChild, type: unknown) {
  return typeof child == "object" && child !== null && (child as VNode).type === type;
}

/**
 * Table of `THeader` and `TEntry` rows. The `THeader` rows that come first,
 * as direct children, go in a `<thead>`, which is repeated at the top of every
 * page the table continues on.
 */
export function Table({ className, headerClass, cellClass, children, ...props }: TableProps) {
  const { style, rest } = tableStyle(props);
  const rows = toChildArray(children);
  const firstBodyRow = rows.findIndex((row) => !isA(row, THeader));
  const head = firstBodyRow == -1 ? rows : rows.slice(0, firstBodyRow);
  const body = firstBodyRow == -1 ? [] : rows.slice(firstBodyRow);

  return (
    <table className={cx("table--container", className)} style={style} {...rest}>
      <TableContext.Provider value={{ headerClass, cellClass }}>
        {head.length > 0 && <thead>{head}</thead>}
        {body.length > 0 && <tbody>{body}</tbody>}
      </TableContext.Provider>
    </table>
  );
}

type RowProps = ComponentProps<
  "tr",
  TableStyleProps & {
    /**
     * The row's cells, one per entry: `content={["a", 3, <TD colspan={2}>x</TD>]}`.
     * An entry that is already a `TD`/`TH` is rendered as is, with its own
     * props only (`cellClass`/`headerClass` are not added); anything else is
     * wrapped in a cell. `null` gives an empty cell.
     */
    content?: ComponentChild[];
    /**
     * The row's cells as children, an alternative to `content` (given both,
     * `content` comes first). Each child is a cell: `<TEntry>{a}{b}</TEntry>`.
     * Wrap a cell made of several nodes in `<>...</>` or `<TD>`. `null` and
     * `false` children are dropped, so use `content` or an explicit `<TD />`
     * for an empty cell.
     */
    children?: ComponentChildren;
  }
>;

export type THeaderProps = RowProps;

export type TEntryProps = RowProps & {
  /** Row header: first cell of the row, as a `<th scope="row">` (or your own `TH`). */
  header?: ComponentChild;
};

function cells(content: ComponentChild[] | undefined, children: ComponentChildren) {
  return [...(content ?? []), ...toChildArray(children)];
}

/** Row of header cells (`<th>`). */
export function THeader({ content, children, className, ...props }: THeaderProps) {
  const { style, rest } = tableStyle(props);
  return (
    <tr className={cx("table--header-row", className)} style={style} {...rest}>
      <TableContext.Consumer>
        {({ headerClass }) =>
          cells(content, children).map((cell) =>
            isA(cell, TH) ? cell : <th className={cx("table--header", headerClass)}>{cell}</th>,
          )
        }
      </TableContext.Consumer>
    </tr>
  );
}

/** Row of cells (`<td>`), with an optional row `header`. */
export function TEntry({ content, children, header, className, ...props }: TEntryProps) {
  const { style, rest } = tableStyle(props);
  return (
    <tr className={cx("table--cell-row", className)} style={style} {...rest}>
      <TableContext.Consumer>
        {({ headerClass, cellClass }) => (
          <>
            {header != null &&
              header !== false &&
              (isA(header, TH) ? (
                header
              ) : (
                <th className={cx("table--header", headerClass)} scope="row">
                  {header}
                </th>
              ))}
            {cells(content, children).map((cell) =>
              isA(cell, TD) ? cell : <td className={cx("table--cell", cellClass)}>{cell}</td>,
            )}
          </>
        )}
      </TableContext.Consumer>
    </tr>
  );
}

export type TDProps = ComponentProps<"td", TableStyleProps>;

/** A `<td>` written by hand, for `colspan`, `rowspan`, or its own class and styling. */
export function TD({ className, ...props }: TDProps) {
  const { style, rest } = tableStyle(props);
  return <td className={cx("table--cell", className)} style={style} {...rest} />;
}

export type THProps = ComponentProps<"th", TableStyleProps>;

/** A `<th>` written by hand, for `colspan`, `rowspan`, `scope`, or its own class and styling. */
export function TH({ className, ...props }: THProps) {
  const { style, rest } = tableStyle(props);
  return <th className={cx("table--header", className)} style={style} {...rest} />;
}
