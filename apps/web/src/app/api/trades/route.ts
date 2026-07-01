import { NextRequest, NextResponse } from 'next/server';
import { tradeService } from '@tradingos/core';
import { CreateTradeSchema } from '@tradingos/shared';
import { auth } from '@/lib/auth';
import { isAppError } from '@tradingos/core';

export async function GET(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const status = searchParams.get('status') ?? undefined;
    const symbol = searchParams.get('symbol') ?? undefined;
    const cursor = searchParams.get('cursor') ?? undefined;
    const limitParam = searchParams.get('limit');
    const paginated = searchParams.get('paginated') === 'true';

    if (paginated) {
      const limit = limitParam ? Number(limitParam) : undefined;
      const result = await tradeService.getUserTradesPaginated(session.user.id, { status, symbol, cursor, limit });
      return NextResponse.json({ success: true, data: result.items, nextCursor: result.nextCursor, hasMore: result.hasMore });
    }

    const trades = await tradeService.getUserTrades(session.user.id, { status, symbol });
    return NextResponse.json({ success: true, data: trades });
  } catch (error) {
    if (isAppError(error)) {
      return NextResponse.json({ success: false, error: error.message }, { status: error.statusCode });
    }
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json() as unknown;
    const input = CreateTradeSchema.parse(body);
    const trade = await tradeService.createTrade(session.user.id, input);
    return NextResponse.json({ success: true, data: trade }, { status: 201 });
  } catch (error) {
    if (isAppError(error)) {
      return NextResponse.json({ success: false, error: error.message }, { status: error.statusCode });
    }
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 });
  }
}
