import { NextResponse } from 'next/server';
import { updateTask } from '@/lib/taskStore';

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const body = await req.json();
  const patch: any = {};
  if (body?.title !== undefined) patch.title = String(body.title);
  if (body?.details !== undefined) patch.details = body.details ? String(body.details) : undefined;
  if (body?.status !== undefined) patch.status = String(body.status);

  const updated = await updateTask(id, patch);
  if (!updated) return new NextResponse('not found', { status: 404 });
  return NextResponse.json({ task: updated });
}
