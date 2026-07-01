import { NextRequest, NextResponse } from 'next/server';
import { db } from '@tradingos/db';
import { z } from 'zod';
import { logger } from '@/lib/logger';

const schema = z.object({ token: z.string().min(1) });

export async function POST(req: NextRequest) {
  try {
    const body = await req.json() as unknown;
    const { token } = schema.parse(body);

    const record = await db.verificationToken.findUnique({ where: { token } });
    if (!record || record.expires < new Date()) {
      return NextResponse.json({ error: 'Verification link is invalid or has expired' }, { status: 400 });
    }

    const user = await db.user.update({
      where: { email: record.identifier },
      data: { emailVerified: new Date() },
    });

    await db.verificationToken.delete({ where: { token } });
    logger.info('email_verified', { userId: user.id, email: user.email });

    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: 'Verification failed' }, { status: 400 });
  }
}
