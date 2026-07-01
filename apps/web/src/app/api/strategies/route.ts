import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { db } from '@tradingos/db';
import { z } from 'zod';

const CreateStrategySchema = z.object({
  name: z.string().min(1),
  description: z.string().default(''),
  assetClasses: z.array(z.string()).default([]),
  timeframes: z.array(z.string()).default([]),
  rules: z.array(z.string()).default([]),
});

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const strategies = await db.strategy.findMany({
    where: { userId: session.user.id },
    include: { _count: { select: { trades: true } } },
    orderBy: { updatedAt: 'desc' },
  });

  return NextResponse.json({ success: true, data: strategies });
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const body = await req.json() as unknown;
  const input = CreateStrategySchema.parse(body);

  const strategy = await db.strategy.create({
    data: { ...input, userId: session.user.id },
  });

  return NextResponse.json({ success: true, data: strategy }, { status: 201 });
}
