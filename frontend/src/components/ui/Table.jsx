import { EmptyState } from './EmptyState';
import { LoadingState } from './Loading';

export function Table({
  columns = [],
  data = [],
  keyField = 'id',
  loading = false,
  emptyTitle = 'No entries found',
  emptyDescription = 'Records matching your criteria will appear here.',
  caption,
  className = '',
}) {
  if (loading) {
    return <LoadingState message="Loading records..." />;
  }

  if (!data.length) {
    return <EmptyState title={emptyTitle} description={emptyDescription} />;
  }

  return (
    <div className={`w-full overflow-x-auto rounded-xl border border-[#252525] bg-[#161616] ${className}`}>
      <table className="w-full border-collapse text-left text-sm">
        {caption && <caption className="sr-only">{caption}</caption>}
        <thead>
          <tr className="border-b border-[#252525] bg-[#101010]">
            {columns.map((col) => (
              <th
                key={col.key}
                scope="col"
                className={`px-4 py-3 text-xs font-semibold uppercase tracking-wider text-[#B89A5A] ${col.headerClassName || ''}`}
              >
                {col.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-[#252525]">
          {data.map((row, rowIndex) => (
            <tr key={row[keyField] ?? rowIndex} className="hover:bg-[#252525]/35 transition-colors">
              {columns.map((col) => (
                <td key={col.key} className={`px-4 py-3.5 text-[#F5F5F5] align-middle ${col.cellClassName || ''}`}>
                  {col.render ? col.render(row) : row[col.key]}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
