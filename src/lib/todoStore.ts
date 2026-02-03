import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';

export type Status = 'inbox' | 'todo' | 'doing' | 'done';

export type Task = {
  id: string;
  title: string;
  status: Status;
  createdAt: string;
  updatedAt: string;
  source?: string;
  details?: string;
};

const DEFAULT_TODO_PATH = path.resolve(process.cwd(), '..', 'TODO.md');

function nowIsoChicago(): string {
  // Store as ISO (UTC) but display in Chicago on the client.
  return new Date().toISOString();
}

function taskId(): string {
  return crypto.randomUUID();
}

type ParsedDoc = {
  prelude: string;
  tasks: Task[];
  epilogue: string;
};

const BEGIN = '<!-- MISSION_CONTROL:TASKS:BEGIN -->';
const END = '<!-- MISSION_CONTROL:TASKS:END -->';

function ensureContainer(md: string): string {
  if (md.includes(BEGIN) && md.includes(END)) return md;
  const block = [
    '# TODO',
    '',
    '> Managed by Mission Control (Kanban). You can edit titles, but keep the JSON comments intact.',
    '',
    BEGIN,
    '<!-- tasks: [] -->',
    END,
    '',
  ].join('\n');

  if (!md.trim()) return block;
  return `${md.trimEnd()}\n\n${block}`;
}

function parse(md: string): ParsedDoc {
  const ensured = ensureContainer(md);
  const beginIdx = ensured.indexOf(BEGIN);
  const endIdx = ensured.indexOf(END);
  const prelude = ensured.slice(0, beginIdx + BEGIN.length);
  const between = ensured.slice(beginIdx + BEGIN.length, endIdx);
  const epilogue = ensured.slice(endIdx);

  const match = between.match(/<!--\s*tasks:\s*(\[.*\])\s*-->/s);
  const json = match?.[1] ?? '[]';
  let tasks: Task[] = [];
  try {
    tasks = JSON.parse(json);
  } catch {
    tasks = [];
  }
  return { prelude, tasks, epilogue };
}

function serialize(doc: ParsedDoc): string {
  const json = JSON.stringify(doc.tasks, null, 2);
  const between = `\n<!-- tasks: ${json} -->\n`;
  const rebuilt = `${doc.prelude}${between}${doc.epilogue}`;
  return rebuilt;
}

export async function getTodoPath(): Promise<string> {
  return process.env.MISSION_CONTROL_TODO_PATH
    ? path.resolve(process.env.MISSION_CONTROL_TODO_PATH)
    : DEFAULT_TODO_PATH;
}

async function readDoc(): Promise<ParsedDoc> {
  const p = await getTodoPath();
  let md = '';
  try {
    md = await fs.readFile(p, 'utf8');
  } catch {
    md = '';
  }
  return parse(md);
}

async function writeDoc(doc: ParsedDoc): Promise<void> {
  const p = await getTodoPath();
  await fs.mkdir(path.dirname(p), { recursive: true });
  await fs.writeFile(p, serialize(doc), 'utf8');
}

export async function listTasks(): Promise<Task[]> {
  const doc = await readDoc();
  return doc.tasks;
}

export async function addTask(input: { title: string; details?: string; source?: string; status?: Status }): Promise<Task> {
  const doc = await readDoc();
  const now = nowIsoChicago();
  const t: Task = {
    id: taskId(),
    title: input.title,
    details: input.details,
    source: input.source,
    status: input.status ?? 'inbox',
    createdAt: now,
    updatedAt: now,
  };
  doc.tasks.push(t);
  await writeDoc(doc);
  return t;
}

export async function updateTask(id: string, patch: Partial<Pick<Task, 'title' | 'details' | 'status'>>): Promise<Task | null> {
  const doc = await readDoc();
  const idx = doc.tasks.findIndex((t) => t.id === id);
  if (idx === -1) return null;
  const existing = doc.tasks[idx];
  const next: Task = {
    ...existing,
    ...patch,
    updatedAt: nowIsoChicago(),
  };
  doc.tasks[idx] = next;
  await writeDoc(doc);
  return next;
}

export async function findByFingerprint(fingerprint: string): Promise<Task | null> {
  const doc = await readDoc();
  return doc.tasks.find((t) => (t.details ?? '').includes(`fingerprint:${fingerprint}`)) ?? null;
}
