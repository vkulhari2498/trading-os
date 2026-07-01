import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { db } from '@tradingos/db';
import { detectPatterns, computePerformanceMetrics } from '@tradingos/analytics';
import Anthropic from '@anthropic-ai/sdk';
import { subDays } from 'date-fns';

export const runtime = 'nodejs';

export async function POST(_req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const apiKey = process.env['ANTHROPIC_API_KEY'];
  if (!apiKey) {
    return NextResponse.json({ error: 'AI review is not configured. Add ANTHROPIC_API_KEY in Settings.' }, { status: 400 });
  }

  const weekAgo = subDays(new Date(), 7);
  const trades = await db.trade.findMany({
    where: { userId: session.user.id, status: 'CLOSED', exitTime: { gte: weekAgo } },
    select: {
      symbol: true, direction: true, netPnL: true, rMultiple: true, grade: true,
      mistakes: true, session: true, notes: true, entryTime: true, createdAt: true,
    },
    orderBy: { exitTime: 'asc' },
  });

  if (trades.length === 0) {
    return NextResponse.json({ error: 'No closed trades found in the last 7 days' }, { status: 400 });
  }

  const allTrades = await db.trade.findMany({
    where: { userId: session.user.id, status: 'CLOSED' },
    select: { netPnL: true, rMultiple: true, session: true, symbol: true, mistakes: true, entryTime: true, createdAt: true, grossPnL: true, fees: true },
  });
  const patterns = detectPatterns(allTrades);
  const metrics = computePerformanceMetrics(trades.map((t) => ({
    netPnL: t.netPnL ?? 0, grossPnL: t.netPnL, rMultiple: t.rMultiple, fees: 0,
  })));

  const tradesSummary = trades.map((t, i) =>
    `${i + 1}. ${t.symbol} ${t.direction} | P&L: $${t.netPnL?.toFixed(2)} | R: ${t.rMultiple?.toFixed(2)} | Grade: ${t.grade ?? 'ungraded'} | Mistakes: ${t.mistakes.join(', ') || 'none'}`
  ).join('\n');

  const patternsSummary = patterns.slice(0, 5).map((p) => `- [${p.confidence}] ${p.title}: ${p.description}`).join('\n');

  const context = `
Week Summary (last 7 days):
- Total trades: ${trades.length}
- Net P&L: $${metrics.netPnL.toFixed(2)}
- Win Rate: ${(metrics.winRate * 100).toFixed(1)}%
- Avg R-Multiple: ${metrics.averageRMultiple.toFixed(2)}R
- Profit Factor: ${metrics.profitFactor.toFixed(2)}

Trades:
${tradesSummary}

Detected Patterns (from full trade history, statistically validated):
${patternsSummary || 'No significant patterns detected yet — need more trade history.'}
`.trim();

  const systemPrompt = `You are an expert trading coach writing a Sunday weekly review for a discretionary trader. Use ONLY the data provided — never invent details.

Structure the review with these sections:
1. **Week Summary** — 2-3 sentences on overall performance
2. **What Worked** — specific, evidence-based
3. **What To Fix** — specific, evidence-based, reference the detected patterns if relevant
4. **Focus for Next Week** — one clear, actionable priority

Keep it under 350 words. Be direct and honest — no generic motivational language. Ground every claim in the numbers given.`;

  const anthropic = new Anthropic({ apiKey });
  const message = await anthropic.messages.create({
    model: 'claude-sonnet-4-6',
    max_tokens: 1200,
    system: systemPrompt,
    messages: [{ role: 'user', content: context }],
  });

  const text = message.content.map((b) => b.type === 'text' ? b.text : '').join('');

  const review = await db.aIReview.create({
    data: {
      userId: session.user.id,
      type: 'WEEKLY',
      content: { text, patterns },
      summary: text.slice(0, 500),
      modelUsed: 'claude-sonnet-4-6',
      tokenCount: message.usage.output_tokens,
    },
  });

  return NextResponse.json({ success: true, data: { text, patterns, metrics, reviewId: review.id } });
}
