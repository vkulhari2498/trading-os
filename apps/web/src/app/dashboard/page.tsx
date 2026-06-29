import { Header } from '@/components/layout/header';
import { StatCard } from '@tradingos/ui';

export default function DashboardPage() {
  // Static for now — will be wired to real data in EPIC-004
  const stats = [
    { title: 'Net P&L', value: '+$2,340', subtitle: 'This month', trend: 'up' as const },
    { title: 'Win Rate', value: '64%', subtitle: '32 of 50 trades', trend: 'up' as const },
    { title: 'Profit Factor', value: '1.84', subtitle: '↑ vs last month', trend: 'up' as const },
    { title: 'Avg R-Multiple', value: '+0.72R', subtitle: 'Per closed trade', trend: 'up' as const },
    { title: 'Open Trades', value: '3', subtitle: 'Across 2 symbols', trend: 'neutral' as const },
    { title: 'Decision Score', value: '78/100', subtitle: '+4 pts this week', trend: 'up' as const },
  ];

  return (
    <>
      <Header title="Overview" />
      <div className="p-6 space-y-6">
        <div>
          <h2 className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-3">
            Performance
          </h2>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
            {stats.map((s) => (
              <StatCard key={s.title} {...s} />
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="rounded-xl border border-border bg-card p-5">
            <p className="text-sm font-medium text-muted-foreground mb-4">Recent Trades</p>
            <div className="space-y-2">
              {[
                { symbol: 'NQ', dir: 'LONG', pnl: '+$480', r: '+1.2R', status: 'CLOSED' },
                { symbol: 'ES', dir: 'SHORT', pnl: '-$200', r: '-0.5R', status: 'CLOSED' },
                { symbol: 'EURUSD', dir: 'LONG', pnl: '—', r: '—', status: 'OPEN' },
              ].map((t, i) => (
                <div key={i} className="flex items-center justify-between py-2 border-b border-border last:border-0">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium">{t.symbol}</span>
                    <span className={`text-xs px-1.5 py-0.5 rounded ${t.dir === 'LONG' ? 'bg-green-500/10 text-green-500' : 'bg-red-500/10 text-red-500'}`}>{t.dir}</span>
                  </div>
                  <div className="text-right">
                    <p className={`text-sm font-medium tabular-nums ${t.pnl.startsWith('+') ? 'text-green-500' : t.pnl.startsWith('-') ? 'text-red-500' : 'text-muted-foreground'}`}>{t.pnl}</p>
                    <p className="text-xs text-muted-foreground">{t.r}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-border bg-card p-5">
            <p className="text-sm font-medium text-muted-foreground mb-4">Today's Focus</p>
            <div className="space-y-3">
              {[
                { label: 'Pre-market review', done: true },
                { label: 'Check open positions', done: true },
                { label: 'Journal yesterday\'s trades', done: false },
                { label: 'Update strategy notes', done: false },
              ].map((item, i) => (
                <div key={i} className="flex items-center gap-2.5">
                  <div className={`w-4 h-4 rounded flex items-center justify-center text-xs ${item.done ? 'bg-primary text-primary-foreground' : 'border border-border'}`}>
                    {item.done && '✓'}
                  </div>
                  <span className={`text-sm ${item.done ? 'line-through text-muted-foreground' : 'text-foreground'}`}>{item.label}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
