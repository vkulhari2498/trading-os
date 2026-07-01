import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { db } from '@tradingos/db';
import { z } from 'zod';

// Normalized row shape the client sends after parsing/mapping CSV columns
const ImportRowSchema = z.object({
  symbol: z.string().min(1),
  direction: z.enum(['LONG', 'SHORT']),
  assetClass: z.enum(['FOREX', 'STOCKS', 'FUTURES', 'CRYPTO', 'OPTIONS', 'CFD']).default('STOCKS'),
  entryPrice: z.number(),
  exitPrice: z.number(),
  quantity: z.number(),
  entryTime: z.string(),
  exitTime: z.string(),
  fees: z.number().default(0),
});

const ImportSchema = z.object({
  rows: z.array(ImportRowSchema).max(2000),
});

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    const body = await req.json() as unknown;
    const { rows } = ImportSchema.parse(body);

    if (rows.length === 0) {
      return NextResponse.json({ error: 'No valid rows to import' }, { status: 400 });
    }

    let imported = 0;
    const errors: { row: number; error: string }[] = [];

    for (let i = 0; i < rows.length; i++) {
      const row = rows[i]!;
      try {
        const grossPnL = row.direction === 'LONG'
          ? (row.exitPrice - row.entryPrice) * row.quantity
          : (row.entryPrice - row.exitPrice) * row.quantity;
        const netPnL = grossPnL - row.fees;

        await db.trade.create({
          data: {
            userId: session.user.id,
            symbol: row.symbol.toUpperCase(),
            assetClass: row.assetClass,
            direction: row.direction,
            status: 'CLOSED',
            currency: 'USD',
            entryPrice: row.entryPrice,
            exitPrice: row.exitPrice,
            quantity: row.quantity,
            entryTime: new Date(row.entryTime),
            exitTime: new Date(row.exitTime),
            fees: row.fees,
            grossPnL,
            netPnL,
            tags: ['imported'],
          },
        });
        imported++;
      } catch {
        errors.push({ row: i + 1, error: 'Failed to create trade' });
      }
    }

    await db.auditLog.create({
      data: {
        userId: session.user.id,
        action: 'TRADES_IMPORTED',
        entityType: 'Trade',
        newValue: { imported, failed: errors.length },
      },
    });

    return NextResponse.json({ success: true, data: { imported, failed: errors.length, errors: errors.slice(0, 20) } });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: 'Invalid data format', details: error.errors.slice(0, 5) }, { status: 400 });
    }
    return NextResponse.json({ error: 'Import failed' }, { status: 500 });
  }
}
