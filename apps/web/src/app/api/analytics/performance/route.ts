import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { db } from '@tradingos/db';
import { computePerformanceMetrics, buildEquityCurve, computeDecisionQualityScore } from '@tradingos/analytics';

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const trades = await db.trade.findMany({
    where: { userId: session.user.id, status: 'CLOSED' },
    include: { plan: { select: { checklistCompleted: true } } },
    orderBy: { exitTime: 'asc' },
  });

  const metrics = computePerformanceMetrics(trades.map((t) => ({
    netPnL: t.netPnL ?? 0,
    grossPnL: t.grossPnL,
    rMultiple: t.rMultiple,
    fees: t.fees ?? 0,
  })));

  const equity = buildEquityCurve(
    trades.map((t) => ({ netPnL: t.netPnL ?? 0, exitTime: t.exitTime, createdAt: t.createdAt })),
    10000,
  );

  const dqs = computeDecisionQualityScore(trades.map((t) => ({
    isReviewed: t.isReviewed,
    plan: t.plan,
    grade: t.grade,
    mistakes: t.mistakes,
    rMultiple: t.rMultiple,
  })));

  return NextResponse.json({ success: true, data: { metrics, equity, dqs } });
}
