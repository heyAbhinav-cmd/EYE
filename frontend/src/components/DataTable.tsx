import { ChevronUp, ChevronDown } from 'lucide-react';

export interface Column<T> {
  key: string;
  header: string;
  render: (row: T) => React.ReactNode;
  sortable?: boolean;
  width?: string;
}

interface DataTableProps<T> {
  columns: Column<T>[];
  rows: T[];
  getRowKey: (row: T) => string;
  onRowClick?: (row: T) => void;
  loading?: boolean;
  error?: string | null;
  emptyMessage?: string;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  onSort?: (key: string) => void;
  selectedKey?: string;
}

export default function DataTable<T>({
  columns,
  rows,
  getRowKey,
  onRowClick,
  loading,
  error,
  emptyMessage = 'No records found.',
  sortBy,
  sortOrder,
  onSort,
  selectedKey,
}: DataTableProps<T>) {
  return (
    <div className="w-full overflow-x-auto">
      <table className="w-full border-collapse text-xs" style={{ tableLayout: 'fixed' }}>
        <thead>
          <tr style={{ background: 'var(--bg-base)' }}>
            {columns.map(col => (
              <th
                key={col.key}
                style={{
                  width: col.width,
                  padding: '8px 12px',
                  textAlign: 'left',
                  color: 'var(--text-muted)',
                  fontWeight: 600,
                  letterSpacing: '0.08em',
                  textTransform: 'uppercase',
                  fontSize: '9px',
                  borderBottom: '1px solid rgba(255,255,255,0.06)',
                  userSelect: 'none',
                  cursor: col.sortable && onSort ? 'pointer' : 'default',
                  whiteSpace: 'nowrap',
                }}
                onClick={() => col.sortable && onSort?.(col.key)}
              >
                <span className="flex items-center gap-1">
                  {col.header}
                  {col.sortable && sortBy === col.key && (
                    sortOrder === 'asc'
                      ? <ChevronUp size={10} style={{ color: 'var(--accent)' }} />
                      : <ChevronDown size={10} style={{ color: 'var(--accent)' }} />
                  )}
                  {col.sortable && sortBy !== col.key && (
                    <ChevronDown size={10} style={{ color: 'var(--text-muted)', opacity: 0.3 }} />
                  )}
                </span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {loading && (
            <tr>
              <td colSpan={columns.length} style={{ padding: '40px', textAlign: 'center' }}>
                <div className="flex items-center justify-center gap-3">
                  <div className="w-5 h-5 rounded-full border-2 border-white/10 border-t-[var(--accent)] animate-spin" />
                  <span style={{ color: 'var(--text-muted)' }}>Loading…</span>
                </div>
              </td>
            </tr>
          )}

          {!loading && error && (
            <tr>
              <td colSpan={columns.length} style={{ padding: '40px', textAlign: 'center', color: 'var(--critical)' }}>
                {error}
              </td>
            </tr>
          )}

          {!loading && !error && rows.length === 0 && (
            <tr>
              <td colSpan={columns.length} style={{ padding: '40px', textAlign: 'center', color: 'var(--text-muted)' }}>
                {emptyMessage}
              </td>
            </tr>
          )}

          {!loading && !error && rows.map((row, i) => {
            const key = getRowKey(row);
            const isSelected = key === selectedKey;
            return (
              <tr
                key={key}
                onClick={() => onRowClick?.(row)}
                style={{
                  height: 36,
                  background: isSelected
                    ? 'rgba(255,43,43,0.08)'
                    : i % 2 === 0 ? 'var(--bg-panel)' : 'var(--bg-base)',
                  cursor: onRowClick ? 'pointer' : 'default',
                  borderBottom: '1px solid rgba(255,255,255,0.04)',
                  outline: isSelected ? '1px solid rgba(255,43,43,0.3)' : 'none',
                }}
                onMouseEnter={e => {
                  if (!isSelected) (e.currentTarget as HTMLElement).style.background = 'var(--bg-hover)';
                }}
                onMouseLeave={e => {
                  if (!isSelected) (e.currentTarget as HTMLElement).style.background =
                    i % 2 === 0 ? 'var(--bg-panel)' : 'var(--bg-base)';
                }}
              >
                {columns.map(col => (
                  <td
                    key={col.key}
                    style={{
                      padding: '0 12px',
                      color: 'var(--text-primary)',
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      maxWidth: col.width ?? 'auto',
                    }}
                  >
                    {col.render(row)}
                  </td>
                ))}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
