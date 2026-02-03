import { NextResponse } from 'next/server';
import { runIngestion } from '@/lib/ingest';

export async function GET() {
  const result = await runIngestion();
  return NextResponse.json({ ok: true, ...result });
}

export async function POST() {
  const result = await runIngestion();
  return NextResponse.json({ ok: true, ...result });
}
