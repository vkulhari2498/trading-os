import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { db } from '@tradingos/db';
import { detectPatterns } from '@tradingos/analytics';

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const trades = await db.trade.findMany({
    where: { userId: session.user.id, status: 'CLOSED' },
    select: { netPnL: true, rMultiple: true, session: true, symbol: true, mistakes: true, entryTime: true, createdAt: true },
  });

  const patterns = detectPatterns(trades);
  return NextResponse.json({ success: true, data: patterns });
}
