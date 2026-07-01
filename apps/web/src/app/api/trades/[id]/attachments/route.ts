import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { db } from '@tradingos/db';
import { writeFile, mkdir } from 'fs/promises';
import path from 'path';

// NOTE: Dev-only local disk storage. In production, swap this for MinIO/S3 upload
// using the MinIO client configured in @tradingos/config.

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { id } = await params;
  const trade = await db.trade.findUnique({ where: { id } });
  if (!trade || trade.userId !== session.user.id) return NextResponse.json({ error: 'Not found' }, { status: 404 });

  const formData = await req.formData();
  const file = formData.get('file') as File | null;
  if (!file) return NextResponse.json({ error: 'No file provided' }, { status: 400 });

  const bytes = await file.arrayBuffer();
  const buffer = Buffer.from(bytes);

  const uploadDir = path.join(process.cwd(), 'public', 'uploads', id);
  await mkdir(uploadDir, { recursive: true });

  const fileName = `${Date.now()}-${file.name.replace(/[^a-zA-Z0-9.-]/g, '_')}`;
  const filePath = path.join(uploadDir, fileName);
  await writeFile(filePath, buffer);

  const fileUrl = `/uploads/${id}/${fileName}`;

  const attachment = await db.attachment.create({
    data: {
      tradeId: id,
      userId: session.user.id,
      type: file.type.startsWith('image/') ? 'IMAGE' : 'DOCUMENT',
      fileName: file.name,
      fileUrl,
      fileSize: buffer.length,
      mimeType: file.type,
    },
  });

  return NextResponse.json({ success: true, data: attachment }, { status: 201 });
}

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { id } = await params;
  const attachments = await db.attachment.findMany({ where: { tradeId: id }, orderBy: { createdAt: 'desc' } });
  return NextResponse.json({ success: true, data: attachments });
}
