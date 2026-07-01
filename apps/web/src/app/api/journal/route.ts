import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { db } from '@tradingos/db';
import { z } from 'zod';

const Schema = z.object({
  date: z.string(),
  sessionType: z.enum(['PRE_MARKET', 'POST_MARKET', 'DAILY']).default('DAILY'),
  emotionBefore: z.string().optional(),
  emotionAfter: z.string().optional(),
  mindsetRating: z.number().min(1).max(10).optional(),
  energyLevel: z.number().min(1).max(10).optional(),
  focusLevel: z.number().min(1).max(10).optional(),
  notes: z.string().optional(),
});

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const logs = await db.psychologyLog.findMany({
    where: { userId: session.user.id },
    orderBy: { date: 'desc' },
    take: 30,
  });
  return NextResponse.json({ success: true, data: logs });
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const body = await req.json() as unknown;
  const input = Schema.parse(body);

  const log = await db.psychologyLog.create({
    data: { ...input, userId: session.user.id, date: new Date(input.date) },
  });
  return NextResponse.json({ success: true, data: log }, { status: 201 });
}
