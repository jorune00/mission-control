import { prisma } from '@/lib/prisma';

export type Status = 'backlog' | 'in_progress' | 'review' | 'done';

export type TaskDTO = {
  id: string;
  title: string;
  details?: string;
  status: Status;
  source?: string;
  fingerprint?: string;
  createdAt: string;
  updatedAt: string;
};

function toDTO(t: any): TaskDTO {
  return {
    id: t.id,
    title: t.title,
    details: t.details ?? undefined,
    status: t.status,
    source: t.source ?? undefined,
    fingerprint: t.fingerprint ?? undefined,
    createdAt: new Date(t.createdAt).toISOString(),
    updatedAt: new Date(t.updatedAt).toISOString(),
  };
}

export async function listTasks(): Promise<TaskDTO[]> {
  const tasks = await prisma.task.findMany({ orderBy: { updatedAt: 'desc' } });
  return tasks.map(toDTO);
}

export async function addTask(input: { title: string; details?: string; source?: string; status?: Status; fingerprint?: string }): Promise<TaskDTO> {
  const t = await prisma.task.create({
    data: {
      title: input.title,
      details: input.details,
      source: input.source,
      status: (input.status ?? 'backlog') as any,
      fingerprint: input.fingerprint,
    },
  });
  return toDTO(t);
}

export async function updateTask(id: string, patch: Partial<{ title: string; details?: string; status: Status }>): Promise<TaskDTO | null> {
  const exists = await prisma.task.findUnique({ where: { id } });
  if (!exists) return null;
  const t = await prisma.task.update({
    where: { id },
    data: {
      title: patch.title,
      details: patch.details,
      status: patch.status as any,
    },
  });
  return toDTO(t);
}

export async function findByFingerprint(fingerprint: string): Promise<TaskDTO | null> {
  const t = await prisma.task.findUnique({ where: { fingerprint } });
  return t ? toDTO(t) : null;
}
