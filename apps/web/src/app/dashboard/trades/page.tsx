'use client';
import { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { useReactTable, getCoreRowModel, getSortedRowModel, getFilteredRowModel, flexRender, type ColumnDef, type SortingState } from '@tanstack/react-table';
import { Header } from '@/components/layout/header';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { EmptyState } from '@/components/ui/empty-state';
import { formatCurrency, formatR, pnlColor, cn } from '@/lib/utils';
import { Plus, ArrowUpDown, ArrowUp, ArrowDown, Search, Filter, ExternalLink, Upload } from 'lucide-react';
import { format } from 'date-fns';

interface Trade {
  id: string; symbol: string; direction: string; status: string;
  netPnL?: number; rMultiple?: number; entryPrice?: number; exitPrice?: number;
  createdAt: string; grade?: string; mistakes: string[];
  strategy?: { name: string } | null; tags: string[];
}

function SortIcon({ sorted }: { sorted: false | 'asc' | 'desc' }) {
  if (!sorted) return <ArrowUpDown className="h-3 w-3 opacity-40" />;
  return sorted === 'asc' ? <ArrowUp className="h-3 w-3 text-primary" /> : <ArrowDown className="h-3 w-3 text-primary" />;
}

// ── Columns ──────────────────────────────────────────────────────────────────
function useColumns(): ColumnDef<Trade>[] {
  return useMemo(() => [
    {
      accessorKey: 'symbol',
      header: ({ column }) => (
        <button className="flex items-center gap-1 font-medium" onClick={() => column.toggleSorting()}>
          Symbol <SortIcon sorted={column.getIsSorted()} />
        </button>
      ),
      cell: ({ row }) => (
        <div className="flex items-center gap-2">
          <span className="font-bold text-sm">{row.original.symbol}</span>
          <Badge variant={row.original.direction === 'LONG' ? 'long' : 'short'} className="text-[10px] px-1.5">
            {row.original.direction}
          </Badge>
        </div>
      ),
    },
    {
      accessorKey: 'status',
      header: 'Status',
      cell: ({ getValue }) => {
        const v = getValue() as string;
        return (
          <Badge variant={v === 'OPEN' ? 'default' : v === 'CLOSED' ? 'muted' : 'secondary'} className="text-[10px]">
            {v}
          </Badge>
        );
      },
    },
    {
      accessorKey: 'strategy',
      header: 'Strategy',
      cell: ({ row }) => (
        <span className="text-xs text-muted-foreground">{row.original.strategy?.name ?? '—'}</span>
      ),
    },
    {
      accessorKey: 'entryPrice',
      header: 'Entry',
      cell: ({ getValue }) => {
        const v = getValue() as number | undefined;
        return <span className="text-xs tabular-nums text-muted-foreground">{v != null ? v.toFixed(2) : '—'}</span>;
      },
    },
    {
      accessorKey: 'exitPrice',
      header: 'Exit',
      cell: ({ getValue }) => {
        const v = getValue() as number | undefined;
        return <span className="text-xs tabular-nums text-muted-foreground">{v != null ? v.toFixed(2) : '—'}</span>;
      },
    },
    {
      accessorKey: 'netPnL',
      header: ({ column }) => (
        <button className="flex items-center gap-1 font-medium" onClick={() => column.toggleSorting()}>
          P&L <SortIcon sorted={column.getIsSorted()} />
        </button>
      ),
      cell: ({ getValue }) => {
        const v = getValue() as number | undefined;
        if (v == null) return <span className="text-xs text-muted-foreground">—</span>;
        return <span className={cn('text-sm font-semibold tabular-nums', pnlColor(v))}>{v >= 0 ? '+' : ''}{formatCurrency(v)}</span>;
      },
    },
    {
      accessorKey: 'rMultiple',
      header: ({ column }) => (
        <button className="flex items-center gap-1 font-medium" onClick={() => column.toggleSorting()}>
          R <SortIcon sorted={column.getIsSorted()} />
        </button>
      ),
      cell: ({ getValue }) => {
        const v = getValue() as number | undefined;
        if (v == null) return <span className="text-xs text-muted-foreground">—</span>;
        return <span className={cn('text-sm font-semibold tabular-nums', pnlColor(v))}>{formatR(v)}</span>;
      },
    },
    {
      accessorKey: 'grade',
      header: 'Grade',
      cell: ({ getValue }) => {
        const g = getValue() as string | undefined;
        if (!g) return <span className="text-xs text-muted-foreground">—</span>;
        const colors: Record<string, string> = { A: 'text-profit', B: 'text-profit/70', C: 'text-warning', D: 'text-loss/70', F: 'text-loss' };
        return <span className={cn('text-sm font-bold', colors[g] ?? '')}>{g}</span>;
      },
    },
    {
      accessorKey: 'createdAt',
      header: ({ column }) => (
        <button className="flex items-center gap-1 font-medium" onClick={() => column.toggleSorting()}>
          Date <SortIcon sorted={column.getIsSorted()} />
        </button>
      ),
      cell: ({ getValue }) => (
        <span className="text-xs text-muted-foreground tabular-nums">{format(new Date(getValue() as string), 'MMM d, yyyy')}</span>
      ),
    },
    {
      id: 'actions',
      cell: ({ row }) => (
        <Link href={`/dashboard/trades/${row.original.id}`} className="opacity-0 group-hover:opacity-100 transition-opacity">
          <Button variant="ghost" size="icon-sm">
            <ExternalLink className="h-3.5 w-3.5" />
          </Button>
        </Link>
      ),
    },
  ], []);
}

// ── Main Component ────────────────────────────────────────────────────────────
const STATUS_FILTERS = ['ALL', 'PLANNED', 'OPEN', 'CLOSED'];

export default function TradesPage() {
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [globalFilter, setGlobalFilter] = useState('');
  const [sorting, setSorting] = useState<SortingState>([{ id: 'createdAt', desc: true }]);
  const columns = useColumns();

  const { data: trades = [], isLoading } = useQuery<Trade[]>({
    queryKey: ['trades', 'all'],
    queryFn: async () => { const r = await fetch('/api/trades'); const d = await r.json() as { data: Trade[] }; return d.data ?? []; },
  });

  const filtered = useMemo(
    () => statusFilter === 'ALL' ? trades : trades.filter((t) => t.status === statusFilter),
    [trades, statusFilter]
  );

  const table = useReactTable({
    data: filtered,
    columns,
    state: { sorting, globalFilter },
    onSortingChange: setSorting,
    onGlobalFilterChange: setGlobalFilter,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
  });

  const closedTrades = trades.filter((t) => t.status === 'CLOSED');
  const totalPnL = closedTrades.reduce((s, t) => s + (t.netPnL ?? 0), 0);
  const winRate = closedTrades.length ? closedTrades.filter((t) => (t.netPnL ?? 0) > 0).length / closedTrades.length : 0;

  return (
    <>
      <Header
        title="Trades"
        subtitle={`${trades.length} total · ${trades.filter((t) => t.status === 'OPEN').length} open`}
        actions={
          <div className="flex items-center gap-2">
            <Link href="/dashboard/trades/import">
              <Button size="sm" variant="outline" className="gap-1.5"><Upload className="h-3.5 w-3.5" />Import CSV</Button>
            </Link>
            <Link href="/dashboard/trades/new">
              <Button size="sm" className="gap-1.5"><Plus className="h-3.5 w-3.5" />Log Trade</Button>
            </Link>
          </div>
        }
      />

      <div className="p-6 space-y-4">
        {/* Summary bar */}
        <div className="grid grid-cols-4 gap-3">
          {[
            { label: 'Total Trades', value: closedTrades.length.toString() },
            { label: 'Win Rate', value: `${(winRate * 100).toFixed(1)}%` },
            { label: 'Net P&L', value: formatCurrency(totalPnL), color: pnlColor(totalPnL) },
            { label: 'Open', value: trades.filter((t) => t.status === 'OPEN').length.toString() },
          ].map(({ label, value, color }) => (
            <div key={label} className="rounded-xl border border-border bg-card px-4 py-3">
              <p className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">{label}</p>
              <p className={cn('text-lg font-bold tabular-nums mt-0.5', color ?? 'text-foreground')}>{value}</p>
            </div>
          ))}
        </div>

        {/* Toolbar */}
        <div className="flex items-center gap-3">
          <div className="flex gap-1">
            {STATUS_FILTERS.map((s) => (
              <button key={s} onClick={() => setStatusFilter(s)}
                className={cn('px-3 py-1.5 rounded-lg text-xs font-medium transition-colors',
                  statusFilter === s ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground hover:text-foreground hover:bg-muted/80'
                )}>
                {s}
              </button>
            ))}
          </div>
          <div className="flex-1 max-w-xs">
            <Input
              placeholder="Search symbol, strategy…"
              value={globalFilter}
              onChange={(e) => setGlobalFilter(e.target.value)}
              prefix={<Search className="h-3.5 w-3.5" />}
              className="h-8 text-xs"
            />
          </div>
          <div className="ml-auto flex items-center gap-2">
            <Button variant="outline" size="sm" className="gap-1.5 text-xs">
              <Filter className="h-3.5 w-3.5" /> Filters
            </Button>
          </div>
        </div>

        {/* Table */}
        <div className="rounded-xl border border-border overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-muted/50 border-b border-border">
              {table.getHeaderGroups().map((hg) => (
                <tr key={hg.id}>
                  {hg.headers.map((header) => (
                    <th key={header.id} className="px-4 py-2.5 text-left text-xs font-medium text-muted-foreground whitespace-nowrap">
                      {flexRender(header.column.columnDef.header, header.getContext())}
                    </th>
                  ))}
                </tr>
              ))}
            </thead>
            <tbody>
              {isLoading ? (
                [...Array(8)].map((_, i) => (
                  <tr key={i} className="border-b border-border">
                    {columns.map((_, j) => (
                      <td key={j} className="px-4 py-3"><Skeleton className="h-4 w-full" /></td>
                    ))}
                  </tr>
                ))
              ) : table.getRowModel().rows.length === 0 ? (
                <tr>
                  <td colSpan={columns.length} className="py-16 text-center">
                    <EmptyState
                      title="No trades yet"
                      description="Log your first trade to start building your edge."
                      action={
                        <Link href="/dashboard/trades/new">
                          <Button size="sm"><Plus className="h-3.5 w-3.5 mr-1" />Log a trade</Button>
                        </Link>
                      }
                    />
                  </td>
                </tr>
              ) : (
                table.getRowModel().rows.map((row) => (
                  <tr key={row.id} className="group border-b border-border last:border-0 hover:bg-muted/20 transition-colors">
                    {row.getVisibleCells().map((cell) => (
                      <td key={cell.id} className="px-4 py-3">
                        {flexRender(cell.column.columnDef.cell, cell.getContext())}
                      </td>
                    ))}
                  </tr>
                ))
              )}
            </tbody>
          </table>
          {!isLoading && table.getRowModel().rows.length > 0 && (
            <div className="px-4 py-3 border-t border-border bg-muted/20 flex items-center justify-between">
              <p className="text-xs text-muted-foreground">{table.getRowModel().rows.length} trades</p>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
