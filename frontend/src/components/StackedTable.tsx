import type { ReactNode } from 'react';

interface Column {
  label: string;
  /** For figures and links that line up on the right when the table has its columns. */
  right?: boolean;
}

const RIGHT = 'tabular-nums @2xl:text-right';

/**
 * A table that lays each row out as a labelled list when its card is too narrow for the columns, so a phone shows
 * every value without scrolling sideways. The first column names the row.
 *
 * The roles are spelled out because some browsers stop treating these elements as a table once their display
 * changes.
 */
export function StackedTable({ columns, children }: { columns: Column[]; children: ReactNode }) {
  return (
    <div className="@container">
      <table role="table" className="block w-full text-left text-sm @2xl:table">
        <thead role="rowgroup" className="sr-only text-xs text-muted @2xl:not-sr-only @2xl:table-header-group">
          <tr role="row" className="border-b border-line">
            {columns.map(({ label, right }) => (
              <th
                key={label}
                role="columnheader"
                scope="col"
                className={`py-2 pr-3 font-medium last:pr-0 ${right ? RIGHT : ''}`}
              >
                {label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody role="rowgroup" className="block divide-y divide-line @2xl:table-row-group">
          {children}
        </tbody>
      </table>
    </div>
  );
}

export function StackedRow({ children }: { children: ReactNode }) {
  return (
    <tr role="row" className="block py-3 first:pt-0 last:pb-0 @2xl:table-row">
      {children}
    </tr>
  );
}

/** The cell that names the row. It heads the stacked list, so it carries no label. */
export function StackedRowHeader({ children }: { children: ReactNode }) {
  return (
    <th role="rowheader" scope="row" className="block pb-1 font-medium @2xl:table-cell @2xl:py-2 @2xl:pr-3">
      {children}
    </th>
  );
}

/**
 * One value. When the rows are stacked its column's name is shown beside it. That copy is hidden from screen
 * readers, which already announce the column heading.
 */
export function StackedCell({
  label,
  right = false,
  className = '',
  children,
}: {
  label: string;
  right?: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <td
      role="cell"
      className={`flex items-baseline justify-between gap-4 py-0.5 @2xl:table-cell @2xl:py-2 @2xl:pr-3 @2xl:last:pr-0 ${right ? RIGHT : ''} ${className}`}
    >
      <span aria-hidden="true" className="shrink-0 text-xs font-normal text-muted @2xl:hidden">
        {label}
      </span>
      <span className="@max-2xl:text-right">{children}</span>
    </td>
  );
}
