import { NextRequest, NextResponse } from 'next/server';
import { db } from '@tradingos/db';
import { z } from 'zod';
import crypto from 'crypto';
import { rateLimit, getClientIp } from '@/lib/rate-limit';

const schema = z.object({ email: z.string().email() });

export async function POST(req: NextRequest) {
  const ip = getClientIp(req);
  const { allowed } = rateLimit(`forgot-pw:${ip}`, 3, 15 * 60 * 1000);
  if (!allowed) {
    return NextResponse.json({ error: 'Too many requests. Try again later.' }, { status: 429 });
  }

  try {
    const body = await req.json() as unknown;
    const { email } = schema.parse(body);
    const normalizedEmail = email.toLowerCase().trim();

    const user = await db.user.findUnique({ where: { email: normalizedEmail } });

    // Always return success to avoid leaking which emails are registered
    if (user) {
      const token = crypto.randomBytes(32).toString('hex');
      const expires = new Date(Date.now() + 60 * 60 * 1000); // 1 hour

      await db.verificationToken.deleteMany({ where: { identifier: normalizedEmail } });
      await db.verificationToken.create({
        data: { identifier: normalizedEmail, token, expires },
      });

      // TODO: integrate transactional email (Resend/Postmark/SES).
      // For now, log the reset link to server console for local dev.
      const resetUrl = `${process.env['NEXTAUTH_URL'] ?? 'http://localhost:3000'}/auth/reset-password?token=${token}`;
      console.log(`[Password Reset] ${normalizedEmail}: ${resetUrl}`);
    }

    return NextResponse.json({ success: true, message: 'If an account exists, a reset link has been sent.' });
  } catch {
    return NextResponse.json({ error: 'Invalid request' }, { status: 400 });
  }
}
