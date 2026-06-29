import { cn } from '../lib/utils';
import { Card, CardContent, CardHeader, CardTitle } from './card';

export interface StatCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  trend?: 'up' | 'down' | 'neutral';
  className?: string;
}

export function StatCard({ title, value, subtitle, trend, className }: StatCardProps) {
  return (
    <Card className={cn('', className)}>
      <CardHeader><CardTitle>{title}</CardTitle></CardHeader>
      <CardContent>
        <p className={cn(
          'text-2xl font-bold tabular-nums',
          trend === 'up' && 'text-profit',
          trend === 'down' && 'text-loss',
          (!trend || trend === 'neutral') && 'text-foreground',
        )}>
          {value}
        </p>
        {subtitle && <p className="text-xs text-muted-foreground mt-1">{subtitle}</p>}
      </CardContent>
    </Card>
  );
}
