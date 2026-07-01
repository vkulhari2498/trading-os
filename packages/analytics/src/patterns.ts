// ─── Pattern Detection Engine ──────────────────────────────────────────────
// Rule-based evidence detection over closed trades. No AI required —
// every insight here is a statistically grounded claim with a sample size,
// matching the Evidence Engine principle from the blueprint.

export interface DetectedPattern {
  id: string;
  type: 'warning' | 'strength';
  title: string;
  description: string;
  confidence: 'low' | 'medium' | 'high';
  sampleSize: number;
  metric: { label: string; value: string };
}

interface PatternTrade {
  netPnL: number | null;
  rMultiple: number | null;
  session: string | null;
  symbol: string;
  mistakes: string[];
  entryTime: Date | null;
  createdAt: Date;
}

const MIN_SAMPLE = 5;

function confidenceFor(n: number): 'low' | 'medium' | 'high' {
  if (n >= 20) return 'high';
  if (n >= 10) return 'medium';
  return 'low';
}

export function detectPatterns(trades: PatternTrade[]): DetectedPattern[] {
  const patterns: DetectedPattern[] = [];
  const closed = trades.filter((t) => t.netPnL != null);
  if (closed.length < MIN_SAMPLE) return patterns;

  const overallWinRate = closed.filter((t) => (t.netPnL ?? 0) > 0).length / closed.length;

  // ── Pattern 1: Time-of-day performance ──────────────────────────────────
  const hourBuckets = new Map<number, PatternTrade[]>();
  for (const t of closed) {
    if (!t.entryTime) continue;
    const hour = t.entryTime.getHours();
    const bucket = hourBuckets.get(hour) ?? [];
    bucket.push(t);
    hourBuckets.set(hour, bucket);
  }
  for (const [hour, bucket] of hourBuckets) {
    if (bucket.length < MIN_SAMPLE) continue;
    const wins = bucket.filter((t) => (t.netPnL ?? 0) > 0).length;
    const winRate = wins / bucket.length;
    const diff = winRate - overallWinRate;
    if (Math.abs(diff) >= 0.2) {
      patterns.push({
        id: `hour-${hour}`,
        type: diff < 0 ? 'warning' : 'strength',
        title: diff < 0 ? `Weak performance around ${hour}:00` : `Strong performance around ${hour}:00`,
        description: `Trades entered near ${hour}:00 win ${Math.round(winRate * 100)}% of the time vs your ${Math.round(overallWinRate * 100)}% overall average.`,
        confidence: confidenceFor(bucket.length),
        sampleSize: bucket.length,
        metric: { label: 'Win Rate', value: `${Math.round(winRate * 100)}%` },
      });
    }
  }

  // ── Pattern 2: Mistake → outcome correlation ────────────────────────────
  const mistakeMap = new Map<string, PatternTrade[]>();
  for (const t of closed) {
    for (const m of t.mistakes) {
      const bucket = mistakeMap.get(m) ?? [];
      bucket.push(t);
      mistakeMap.set(m, bucket);
    }
  }
  for (const [mistake, bucket] of mistakeMap) {
    if (bucket.length < MIN_SAMPLE) continue;
    const avgR = bucket.reduce((s, t) => s + (t.rMultiple ?? 0), 0) / bucket.length;
    const restR = closed.filter((t) => !t.mistakes.includes(mistake)).reduce((s, t, _, arr) => s + (t.rMultiple ?? 0) / arr.length, 0);
    if (avgR < restR - 0.3) {
      patterns.push({
        id: `mistake-${mistake}`,
        type: 'warning',
        title: `${mistake.replace('_', ' ')} costs you R`,
        description: `Trades with ${mistake.replace('_', ' ').toLowerCase()} average ${avgR.toFixed(2)}R vs ${restR.toFixed(2)}R for trades without it.`,
        confidence: confidenceFor(bucket.length),
        sampleSize: bucket.length,
        metric: { label: 'Avg R Loss', value: `${(avgR - restR).toFixed(2)}R` },
      });
    }
  }

  // ── Pattern 3: Session performance ──────────────────────────────────────
  const sessionMap = new Map<string, PatternTrade[]>();
  for (const t of closed) {
    if (!t.session) continue;
    const bucket = sessionMap.get(t.session) ?? [];
    bucket.push(t);
    sessionMap.set(t.session, bucket);
  }
  for (const [session, bucket] of sessionMap) {
    if (bucket.length < MIN_SAMPLE) continue;
    const expectancy = bucket.reduce((s, t) => s + (t.netPnL ?? 0), 0) / bucket.length;
    const overallExpectancy = closed.reduce((s, t) => s + (t.netPnL ?? 0), 0) / closed.length;
    if (expectancy < overallExpectancy - Math.abs(overallExpectancy) * 0.5 && expectancy < 0) {
      patterns.push({
        id: `session-${session}`,
        type: 'warning',
        title: `${session.replace('_', ' ')} session underperforms`,
        description: `Your ${session.replace('_', ' ').toLowerCase()} session trades average $${expectancy.toFixed(2)} per trade vs $${overallExpectancy.toFixed(2)} overall.`,
        confidence: confidenceFor(bucket.length),
        sampleSize: bucket.length,
        metric: { label: 'Avg P&L', value: `$${expectancy.toFixed(2)}` },
      });
    } else if (expectancy > overallExpectancy * 1.5 && expectancy > 0) {
      patterns.push({
        id: `session-${session}-strong`,
        type: 'strength',
        title: `${session.replace('_', ' ')} is your best session`,
        description: `Trades during ${session.replace('_', ' ').toLowerCase()} average $${expectancy.toFixed(2)} per trade, well above your $${overallExpectancy.toFixed(2)} overall average.`,
        confidence: confidenceFor(bucket.length),
        sampleSize: bucket.length,
        metric: { label: 'Avg P&L', value: `$${expectancy.toFixed(2)}` },
      });
    }
  }

  // ── Pattern 4: Symbol concentration risk ────────────────────────────────
  const symbolMap = new Map<string, PatternTrade[]>();
  for (const t of closed) {
    const bucket = symbolMap.get(t.symbol) ?? [];
    bucket.push(t);
    symbolMap.set(t.symbol, bucket);
  }
  for (const [symbol, bucket] of symbolMap) {
    if (bucket.length < MIN_SAMPLE) continue;
    const winRate = bucket.filter((t) => (t.netPnL ?? 0) > 0).length / bucket.length;
    if (winRate <= 0.3) {
      patterns.push({
        id: `symbol-${symbol}`,
        type: 'warning',
        title: `${symbol} is a recurring loser`,
        description: `${symbol} has only a ${Math.round(winRate * 100)}% win rate across ${bucket.length} trades. Consider whether this setup matches your edge.`,
        confidence: confidenceFor(bucket.length),
        sampleSize: bucket.length,
        metric: { label: 'Win Rate', value: `${Math.round(winRate * 100)}%` },
      });
    }
  }

  // ── Pattern 5: Overtrading (multiple trades same day → degraded performance) ─
  const byDay = new Map<string, PatternTrade[]>();
  for (const t of closed) {
    const key = t.createdAt.toISOString().split('T')[0]!;
    const bucket = byDay.get(key) ?? [];
    bucket.push(t);
    byDay.set(key, bucket);
  }
  const heavyDays = [...byDay.values()].filter((d) => d.length >= 3);
  const lightDays = [...byDay.values()].filter((d) => d.length <= 2);
  if (heavyDays.length >= 3 && lightDays.length >= 3) {
    const heavyR = heavyDays.flat().reduce((s, t) => s + (t.rMultiple ?? 0), 0) / heavyDays.flat().length;
    const lightR = lightDays.flat().reduce((s, t) => s + (t.rMultiple ?? 0), 0) / lightDays.flat().length;
    if (heavyR < lightR - 0.3) {
      patterns.push({
        id: 'overtrading',
        type: 'warning',
        title: 'Overtrading reduces your edge',
        description: `On days with 3+ trades, your average is ${heavyR.toFixed(2)}R vs ${lightR.toFixed(2)}R on lighter days.`,
        confidence: confidenceFor(heavyDays.flat().length),
        sampleSize: heavyDays.flat().length,
        metric: { label: 'R Difference', value: `${(heavyR - lightR).toFixed(2)}R` },
      });
    }
  }

  return patterns.sort((a, b) => {
    const order = { high: 0, medium: 1, low: 2 };
    return order[a.confidence] - order[b.confidence];
  });
}
