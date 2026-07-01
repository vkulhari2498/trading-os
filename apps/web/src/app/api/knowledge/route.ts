import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { db } from '@tradingos/db';
import { z } from 'zod';

const Schema = z.object({
  title: z.string().min(1),
  content: z.string().min(1),
  type: z.enum(['NOTE', 'LESSON', 'CONCEPT', 'RESEARCH']).default('NOTE'),
  tags: z.array(z.string()).default([]),
  sourceUrl: z.string().optional(),
});

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const notes = await db.knowledgeNote.findMany({
    where: { userId: session.user.id },
    orderBy: [{ isPinned: 'desc' }, { updatedAt: 'desc' }],
  });
  return NextResponse.json({ success: true, data: notes });
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const body = await req.json() as unknown;
  const input = Schema.parse(body);
  const note = await db.knowledgeNote.create({ data: { ...input, userId: session.user.id } });
  return NextResponse.json({ success: true, data: note }, { status: 201 });
}
