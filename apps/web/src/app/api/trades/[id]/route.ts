import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { tradeService } from '@tradingos/core';
import { db } from '@tradingos/db';
import { isAppError } from '@tradingos/core';
import { z } from 'zod';
import { captureException } from '@/lib/logger';

const PatchSchema = z.object({
  grade: z.enum(['A', 'B', 'C', 'D', 'F']).optional(),
  mistakes: z.array(z.string()).optional(),
  notes: z.string().optional(),
  isReviewed: z.boolean().optional(),
  exitPrice: z.number().optional(),
  entryPrice: z.number().optional(),
  exitTime: z.string().optional(),
  entryTime: z.string().optional(),
  quantity: z.number().optional(),
  fees: z.number().optional(),
  status: z.string().optional(),
}).partial();

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await auth();
    if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { id } = await params;
    const trade = await tradeService.getTrade(session.user.id, id);
    return NextResponse.json({ success: true, data: trade });
  } catch (error) {
    if (isAppError(error)) return NextResponse.json({ error: error.message }, { status: error.statusCode });
    captureException(error, { route: 'trades/[id]' });
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await auth();
    if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { id } = await params;
    const body = await req.json() as unknown;
    const input = PatchSchema.parse(body);

    // Verify ownership
    await tradeService.getTrade(session.user.id, id);

    const updated = await db.trade.update({
      where: { id },
      data: {
        ...(input.grade !== undefined && { grade: input.grade }),
        ...(input.mistakes !== undefined && { mistakes: input.mistakes as never }),
        ...(input.notes !== undefined && { notes: input.notes }),
        ...(input.isReviewed !== undefined && { isReviewed: input.isReviewed, reviewedAt: input.isReviewed ? new Date() : null }),
        ...(input.exitPrice !== undefined && { exitPrice: input.exitPrice }),
        ...(input.entryPrice !== undefined && { entryPrice: input.entryPrice }),
        ...(input.exitTime !== undefined && { exitTime: new Date(input.exitTime) }),
        ...(input.entryTime !== undefined && { entryTime: new Date(input.entryTime) }),
        ...(input.quantity !== undefined && { quantity: input.quantity }),
        ...(input.fees !== undefined && { fees: input.fees }),
        ...(input.status !== undefined && { status: input.status as never }),
      },
      include: { plan: true, executions: true, attachments: true, strategy: true },
    });

    return NextResponse.json({ success: true, data: updated });
  } catch (error) {
    if (isAppError(error)) return NextResponse.json({ error: error.message }, { status: error.statusCode });
    captureException(error, { route: 'trades/[id]' });
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await auth();
    if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    const { id } = await params;
    await tradeService.deleteTrade(session.user.id, id);
    return NextResponse.json({ success: true });
  } catch (error) {
    if (isAppError(error)) return NextResponse.json({ error: error.message }, { status: error.statusCode });
    captureException(error, { route: 'trades/[id]' });
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
