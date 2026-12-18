import EmptyState from './EmptyState.jsx';

export default function DataTable({ columns, rows, emptyMessage, rowKey = 'id' }) {
  if (!rows.length) {
    return <EmptyState message={emptyMessage} />;
  }

  return (
    <div className="w-full">
      <div className="grid gap-3 md:hidden">
        {rows.map((row, rowIndex) => (
          <article
            className="rounded-lg border border-line bg-surface p-4 shadow-sm"
            key={row[rowKey] ?? rowIndex}
          >
            {columns.map((column) => (
              <div className="flex justify-between gap-4 py-1" key={column.key}>
                <span className="font-medium text-ink-muted">{column.label}</span>
                <span className="text-right text-ink">{row[column.key]}</span>
              </div>
            ))}
          </article>
        ))}
      </div>
      <div className="hidden overflow-x-auto md:block">
        <table className="w-full border-collapse text-left text-sm">
          <thead className="bg-surface-muted text-ink-muted">
            <tr>
              {columns.map((column) => (
                <th className="px-3 py-2 font-medium" key={column.key} scope="col">
                  {column.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, rowIndex) => (
              <tr
                className="border-b border-line last:border-0"
                key={row[rowKey] ?? rowIndex}
              >
                {columns.map((column) => (
                  <td className="px-3 py-3" key={column.key}>
                    {row[column.key]}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
