import { NextRequest, NextResponse } from 'next/server';
import { db } from '@tradingos/db';
import { z } from 'zod';

const schema = z.object({
  name: z.string().min(2),
  email: z.string().email(),
  password: z.string().min(8),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json() as unknown;
    const { name, email, password } = schema.parse(body);

    const existing = await db.user.findUnique({ where: { email } });
    if (existing) return NextResponse.json({ error: 'Email already registered' }, { status: 409 });

    // TODO: Replace with bcrypt in production
    const user = await db.user.create({
      data: {
        name,
        email,
        passwordHash: password,
        preferences: { create: { theme: 'dark' } },
        traderProfile: { create: {} },
      },
    });

    return NextResponse.json({ success: true, data: { id: user.id } }, { status: 201 });
  } catch {
    return NextResponse.json({ error: 'Invalid request' }, { status: 400 });
  }
}
