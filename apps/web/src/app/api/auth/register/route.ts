import { NextRequest, NextResponse } from 'next/server';
import { db } from '@tradingos/db';
import { z } from 'zod';
import crypto from 'crypto';
import { hashPassword, validatePasswordStrength } from '@/lib/auth';
import { rateLimit, getClientIp } from '@/lib/rate-limit';
import { logger } from '@/lib/logger';

const schema = z.object({
  name: z.string().min(2).max(100),
  email: z.string().email().toLowerCase(),
  password: z.string().min(8),
});

export async function POST(req: NextRequest) {
  const ip = getClientIp(req);
  const { allowed } = rateLimit(`register:${ip}`, 5, 15 * 60 * 1000);
  if (!allowed) {
    return NextResponse.json({ error: 'Too many registration attempts. Try again later.' }, { status: 429 });
  }

  try {
    const body = await req.json() as unknown;
    const { name, email, password } = schema.parse(body);

    const strength = validatePasswordStrength(password);
    if (!strength.valid) {
      return NextResponse.json({ error: strength.error }, { status: 400 });
    }

    const existing = await db.user.findUnique({ where: { email } });
    if (existing) return NextResponse.json({ error: 'Email already registered' }, { status: 409 });

    const passwordHash = await hashPassword(password);

    const user = await db.user.create({
      data: {
        name: name.trim(),
        email,
        passwordHash,
        preferences: { create: { theme: 'dark' } },
        traderProfile: { create: {} },
      },
    });

    // Issue an email verification token. User can use the app immediately
    // (emailVerified gates only specific sensitive features, not login),
    // but we want the record of verification status for trust/compliance.
    const verifyToken = crypto.randomBytes(32).toString('hex');
    await db.verificationToken.create({
      data: { identifier: email, token: verifyToken, expires: new Date(Date.now() + 24 * 60 * 60 * 1000) },
    });

    // TODO: send via Resend/Postmark/SES. Logged for local dev visibility.
    const verifyUrl = `${process.env['NEXTAUTH_URL'] ?? 'http://localhost:3000'}/auth/verify-email?token=${verifyToken}`;
    logger.info('email_verification_issued', { email, verifyUrl });

    await db.auditLog.create({
      data: { userId: user.id, action: 'USER_REGISTERED', entityType: 'User', entityId: user.id, ipAddress: ip },
    });

    return NextResponse.json({ success: true, data: { id: user.id } }, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.errors[0]?.message ?? 'Invalid input' }, { status: 400 });
    }
    logger.error('registration_failed', { error: error instanceof Error ? error.message : String(error) });
    return NextResponse.json({ error: 'Registration failed' }, { status: 400 });
  }
}
