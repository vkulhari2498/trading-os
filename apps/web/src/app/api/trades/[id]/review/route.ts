import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { db } from '@tradingos/db';
import Anthropic from '@anthropic-ai/sdk';

export const runtime = 'nodejs';

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const apiKey = process.env['ANTHROPIC_API_KEY'];
  if (!apiKey) {
    return NextResponse.json({ error: 'AI review is not configured. Add ANTHROPIC_API_KEY in Settings.' }, { status: 400 });
  }

  const { id } = await params;
  const trade = await db.trade.findUnique({
    where: { id },
    include: { plan: true, strategy: true },
  });

  if (!trade || trade.userId !== session.user.id) {
    return NextResponse.json({ error: 'Trade not found' }, { status: 404 });
  }

  if (trade.status !== 'CLOSED') {
    return NextResponse.json({ error: 'Only closed trades can be reviewed' }, { status: 400 });
  }

  const anthropic = new Anthropic({ apiKey });

  const tradeContext = `
Trade Details:
- Symbol: ${trade.symbol} (${trade.assetClass})
- Direction: ${trade.direction}
- Strategy: ${trade.strategy?.name ?? 'None specified'}
- Planned Entry: ${trade.plannedEntry ?? 'N/A'}
- Actual Entry: ${trade.entryPrice ?? 'N/A'}
- Stop Loss: ${trade.plannedStopLoss ?? 'N/A'}
- Take Profit: ${trade.plannedTakeProfit ?? 'N/A'}
- Actual Exit: ${trade.exitPrice ?? 'N/A'}
- Net P&L: $${trade.netPnL ?? 0}
- R-Multiple: ${trade.rMultiple ?? 0}R
- Session: ${trade.session ?? 'N/A'}
- Timeframe: ${trade.timeframe ?? 'N/A'}
- Trade Thesis: ${trade.plan?.thesis ?? 'No plan recorded'}
- Entry Trigger: ${trade.plan?.entryTrigger ?? 'N/A'}
- Invalidation: ${trade.plan?.invalidation ?? 'N/A'}
- Trader's Notes: ${trade.notes ?? 'None'}
- Self-assigned Grade: ${trade.grade ?? 'Not graded'}
- Logged Mistakes: ${trade.mistakes.length ? trade.mistakes.join(', ') : 'None'}
`.trim();

  const systemPrompt = `You are an expert trading coach reviewing a discretionary trader's closed trade. Your job is to give an honest, evidence-based review — never generic encouragement, never market predictions.

Analyze:
1. Setup Quality — was the entry justified by the stated thesis?
2. Risk Management — was the stop placement and position sizing logical?
3. Execution — did entry/exit timing align with the plan?
4. What Went Well — be specific
5. What To Improve — be specific and actionable
6. One key takeaway for next time

Keep the review concise (under 300 words), direct, and grounded only in the data provided. Do not invent information not given. Format with short headers and tight paragraphs.`;

  const stream = await anthropic.messages.stream({
    model: 'claude-sonnet-4-6',
    max_tokens: 1000,
    system: systemPrompt,
    messages: [{ role: 'user', content: tradeContext }],
  });

  const encoder = new TextEncoder();
  const readable = new ReadableStream({
    async start(controller) {
      try {
        for await (const event of stream) {
          if (event.type === 'content_block_delta' && event.delta.type === 'text_delta') {
            controller.enqueue(encoder.encode(event.delta.text));
          }
        }
        const finalMessage = await stream.finalMessage();
        const fullText = finalMessage.content.map((b) => b.type === 'text' ? b.text : '').join('');

        await db.aIReview.create({
          data: {
            tradeId: id,
            userId: session.user.id,
            type: 'TRADE',
            content: { text: fullText },
            summary: fullText.slice(0, 500),
            grade: trade.grade,
            modelUsed: 'claude-sonnet-4-6',
            tokenCount: finalMessage.usage.output_tokens,
          },
        });
      } catch (err) {
        controller.error(err);
      } finally {
        controller.close();
      }
    },
  });

  return new Response(readable, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { id } = await params;
  const reviews = await db.aIReview.findMany({
    where: { tradeId: id },
    orderBy: { createdAt: 'desc' },
  });

  return NextResponse.json({ success: true, data: reviews });
}
