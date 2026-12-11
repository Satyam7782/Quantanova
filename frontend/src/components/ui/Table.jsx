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
    <div className={`w-full overflow-x-auto rounded-xl border border-[#D4AF37]/25 bg-[#0A0A0A] ${className}`}>
      <table className="w-full border-collapse text-left text-sm">
        {caption && <caption className="sr-only">{caption}</caption>}
        <thead>
          <tr className="border-b border-[#D4AF37]/25 bg-[#000000]">
            {columns.map((col) => (
              <th
                key={col.key}
                scope="col"
                className={`px-4 py-3 text-xs font-semibold uppercase tracking-wider text-[#D4AF37] ${col.headerClassName || ''}`}
              >
                {col.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-[#D4AF37]/20">
          {data.map((row, rowIndex) => (
            <tr key={row[keyField] ?? rowIndex} className="hover:bg-[#141414]/35 transition-colors">
              {columns.map((col) => (
                <td key={col.key} className={`px-4 py-3.5 text-[#FFFFFF] align-middle ${col.cellClassName || ''}`}>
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
