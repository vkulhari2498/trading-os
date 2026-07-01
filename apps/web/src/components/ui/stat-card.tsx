import { cn } from '@/lib/utils';
import { TrendingUp, TrendingDown, Minus } from 'lucide-react';

interface StatCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  trend?: 'up' | 'down' | 'neutral';
  delta?: string;
  className?: string;
  size?: 'sm' | 'default' | 'lg';
}

export function StatCard({ title, value, subtitle, trend, delta, className, size = 'default' }: StatCardProps) {
  const TrendIcon = trend === 'up' ? TrendingUp : trend === 'down' ? TrendingDown : Minus;
  const trendColor = trend === 'up' ? 'text-profit' : trend === 'down' ? 'text-loss' : 'text-muted-foreground';
  const valueColor = trend === 'up' ? 'text-profit' : trend === 'down' ? 'text-loss' : 'text-foreground';

  return (
    <div className={cn(
      'rounded-xl border border-border bg-card p-5 flex flex-col gap-2 hover:border-border/80 transition-colors group',
      className
    )}>
      <div className="flex items-center justify-between">
        <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">{title}</p>
        {trend && (
          <TrendIcon className={cn('h-3.5 w-3.5 opacity-60 group-hover:opacity-100 transition-opacity', trendColor)} />
        )}
      </div>
      <div className="flex items-end gap-2">
        <p className={cn(
          'font-bold tabular-nums tracking-tight leading-none',
          size === 'sm' ? 'text-xl' : size === 'lg' ? 'text-4xl' : 'text-2xl',
          valueColor
        )}>
          {value}
        </p>
        {delta && (
          <span className={cn('text-xs font-medium mb-0.5 tabular-nums', trendColor)}>{delta}</span>
        )}
      </div>
      {subtitle && <p className="text-xs text-muted-foreground">{subtitle}</p>}
    </div>
  );
}
