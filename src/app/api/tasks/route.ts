import { NextResponse } from 'next/server';
import { addTask, listTasks } from '@/lib/taskStore';

export async function GET() {
  const tasks = await listTasks();
  return NextResponse.json({ tasks });
}

export async function POST(req: Request) {
  const body = await req.json();
  const title = String(body?.title ?? '').trim();
  if (!title) return new NextResponse('title required', { status: 400 });

  const task = await addTask({
    title,
    details: body?.details ? String(body.details) : undefined,
    source: 'manual',
    status: 'backlog',
  });
  return NextResponse.json({ task });
}
