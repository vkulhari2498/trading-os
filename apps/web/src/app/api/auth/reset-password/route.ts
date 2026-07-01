import { NextRequest, NextResponse } from 'next/server';
import { db } from '@tradingos/db';
import { z } from 'zod';
import { hashPassword, validatePasswordStrength } from '@/lib/auth';

const schema = z.object({
  token: z.string().min(1),
  password: z.string().min(8),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json() as unknown;
    const { token, password } = schema.parse(body);

    const strength = validatePasswordStrength(password);
    if (!strength.valid) {
      return NextResponse.json({ error: strength.error }, { status: 400 });
    }

    const record = await db.verificationToken.findUnique({ where: { token } });
    if (!record || record.expires < new Date()) {
      return NextResponse.json({ error: 'Reset link is invalid or has expired' }, { status: 400 });
    }

    const user = await db.user.findUnique({ where: { email: record.identifier } });
    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    const passwordHash = await hashPassword(password);
    await db.user.update({ where: { id: user.id }, data: { passwordHash } });
    await db.verificationToken.delete({ where: { token } });

    await db.auditLog.create({
      data: { userId: user.id, action: 'PASSWORD_RESET', entityType: 'User', entityId: user.id },
    });

    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: 'Invalid request' }, { status: 400 });
  }
}
