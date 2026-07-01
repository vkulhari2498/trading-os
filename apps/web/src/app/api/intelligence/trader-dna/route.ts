import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { db } from '@tradingos/db';
import { computeTraderDNA } from '@tradingos/analytics';

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const trades = await db.trade.findMany({
    where: { userId: session.user.id, status: 'CLOSED' },
    select: { grade: true, mistakes: true, rMultiple: true, netPnL: true, plannedRiskAmount: true, isReviewed: true, createdAt: true },
  });

  const dna = computeTraderDNA(trades);

  if (dna) {
    await db.traderProfile.upsert({
      where: { userId: session.user.id },
      update: { dnaProfile: dna as object },
      create: { userId: session.user.id, dnaProfile: dna as object },
    });
  }

  return NextResponse.json({ success: true, data: dna, reviewedCount: trades.filter((t) => t.grade != null).length });
}
