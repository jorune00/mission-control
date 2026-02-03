import { NextResponse } from 'next/server';
import { exportToTodoMd } from '@/lib/todoExport';

export async function POST() {
  const todoPath = process.env.MISSION_CONTROL_TODO_PATH || '/home/jorune00/.openclaw/workspace/TODO.md';
  const res = await exportToTodoMd(todoPath);
  return NextResponse.json({ ok: true, ...res, todoPath });
}
