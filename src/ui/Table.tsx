import { createContext, type ComponentChild, type VNode } from "preact";
import "./Table.css";
import { cx, mergeStyle, type ComponentProps } from "./utils";
interface TableBaseProps {
  cellBg?: string;
  headerBg?: string;
  cellPadding?: string | number;
  borderWidth?: string | number;
  borderColor?: string;
  borderStyle?:
    | "dotted"
    | "dashed"
    | "solid"
    | "double"
    | "groove"
    | "ridge"
    | "inset"
    | "outset"
    | "none";
}

export interface TableProps extends ComponentProps, TableBaseProps {
  /** Class added to the `<th>` cells that `THeader`/`TEntry` generate. */
  headerClass?: string;
  /** Class added to the `<td>` cells that `TEntry` generates. */
  cellClass?: string;
}

type TableContextType = { headerClass?: string; cellClass?: string };

export const TableContext = createContext<TableContextType>({});

function applyTableStyle(
  base: ComponentProps["style"],
  {
    cellBg,
    cellPadding,
    headerBg,
    borderColor,
    borderStyle,
    borderWidth,
  }: TableBaseProps,
) {
  return mergeStyle(base, {
    "--table--cell-color": cellBg,
    "--table--header-color": headerBg,
    "--table--cell-padding": cellPadding,
    "--table--border-color": borderColor,
    "--table--border-width": borderWidth,
    "--table--border-style": borderStyle,
  });
}

export function Table({
  style,
  className,
  headerClass,
  cellClass,
  children,
  ...props
}: TableProps) {
  return (
    <table
      className={cx("table--container", className)}
      style={applyTableStyle(style, props)}
    >
      <TableContext.Provider value={{ headerClass, cellClass }}>
        <tbody>{children}</tbody>
      </TableContext.Provider>
    </table>
  );
}

export interface TableItemsProps extends ComponentProps, TableBaseProps {
  content: ComponentChild[];
  header?: ComponentChild;
}

export function THeader({
  content,
  style,
  className,
  ...props
}: TableItemsProps) {
  return (
    <tr
      className={cx("table--header-row", className)}
      style={applyTableStyle(style, props)}
    >
      <TableContext.Consumer>
        {({ headerClass }) =>
          content.map((child) => {
            if ((child as VNode)?.type === TH) {
              return child;
            }
            return <th className={cx(headerClass, "table--header")}>{child}</th>;
          })
        }
      </TableContext.Consumer>
    </tr>
  );
}

export function TEntry({
  content,
  header,
  className,
  style,
  ...props
}: TableItemsProps) {
  return (
    <tr
      className={cx("table--cell-row", className)}
      style={applyTableStyle(style, props)}
    >
      <TableContext.Consumer>
        {({ headerClass, cellClass }) => (
          <>
            {header &&
              ((header as VNode)?.type === TH ? (
                header
              ) : (
                <th className={cx(headerClass, "table--header")} scope="row">
                  {header}
                </th>
              ))}
            {content.map((child) => {
              if ((child as VNode)?.type === TD) {
                return child;
              }
              return <td className={cx(cellClass, "table--cell")}>{child}</td>;
            })}
          </>
        )}
      </TableContext.Consumer>
    </tr>
  );
}

export interface TDProps extends ComponentProps, TableBaseProps {
  colspan?: number;
  rowspan?: number;
  headers?: string;
}

export function TD({ style, className, ...props }: TDProps) {
  return (
    <td
      className={cx("table--cell", className)}
      style={applyTableStyle(style, props)}
      {...props}
    />
  );
}

export interface THProps extends ComponentProps, TableBaseProps {
  colspan?: number;
  rowspan?: number;
  headers?: string;
  scope?: "row" | "col" | "rowgroup" | "colgroup";
}

export function TH({ style, className, ...props }: THProps) {
  return (
    <th
      className={cx("table--header", className)}
      style={applyTableStyle(style, props)}
      {...props}
    />
  );
}
