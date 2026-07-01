import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { db } from '@tradingos/db';
import { z } from 'zod';

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { id } = await params;
  const strategy = await db.strategy.findUnique({
    where: { id },
    include: {
      trades: { orderBy: { createdAt: 'desc' } },
      _count: { select: { trades: true } },
    },
  });

  if (!strategy || strategy.userId !== session.user.id) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  }

  return NextResponse.json({ success: true, data: strategy });
}

const PatchSchema = z.object({
  name: z.string().optional(),
  description: z.string().optional(),
  rules: z.array(z.string()).optional(),
  isActive: z.boolean().optional(),
}).partial();

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { id } = await params;
  const existing = await db.strategy.findUnique({ where: { id } });
  if (!existing || existing.userId !== session.user.id) return NextResponse.json({ error: 'Not found' }, { status: 404 });

  const body = await req.json() as unknown;
  const input = PatchSchema.parse(body);

  const updated = await db.strategy.update({
    where: { id },
    data: { ...input, version: existing.version + 1 },
  });

  return NextResponse.json({ success: true, data: updated });
}
