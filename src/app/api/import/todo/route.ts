import { NextResponse } from 'next/server';
import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { addTask } from '@/lib/taskStore';

type Section = 'Inbox' | 'Next' | 'Waiting' | 'Done' | 'Other';

function hash(s: string): string {
  return crypto.createHash('sha1').update(s).digest('hex');
}

function parseTodoMd(md: string): Array<{ title: string; section: Section }> {
  const lines = md.split('\n');
  let section: Section = 'Other';
  const out: Array<{ title: string; section: Section }> = [];

  for (const raw of lines) {
    const line = raw.trim();
    const h = line.match(/^##\s+(.*)$/);
    if (h) {
      const name = h[1].trim().toLowerCase();
      if (name === 'inbox') section = 'Inbox';
      else if (name === 'next') section = 'Next';
      else if (name === 'waiting') section = 'Waiting';
      else if (name === 'done') section = 'Done';
      else section = 'Other';
      continue;
    }

    const bullet = line.match(/^-\s+(.*)$/);
    if (bullet) {
      const title = bullet[1].trim();
      if (!title || title === '(none)') continue;
      out.push({ title, section });
    }
  }

  return out;
}

function mapStatus(section: Section): 'backlog' | 'in_progress' | 'review' | 'done' {
  if (section === 'Done') return 'done';
  if (section === 'Waiting') return 'review';
  // Inbox + Next + Other
  return 'backlog';
}

export async function POST() {
  const todoPath = path.resolve(process.env.MISSION_CONTROL_TODO_PATH || '/home/jorune00/.openclaw/workspace/TODO.md');
  const md = await fs.readFile(todoPath, 'utf8');
  const items = parseTodoMd(md);

  let created = 0;
  let skipped = 0;
  const createdIds: string[] = [];

  for (const it of items) {
    const fingerprint = `todo-md:${hash(`${it.section}:${it.title}`)}`;
    try {
      const t = await addTask({
        title: it.title,
        details: it.section !== 'Other' ? `Imported from TODO.md → ${it.section}` : 'Imported from TODO.md',
        source: 'manual',
        status: mapStatus(it.section),
        fingerprint,
      });
      created++;
      createdIds.push(t.id);
    } catch {
      // unique fingerprint collision => already imported
      skipped++;
    }
  }

  return NextResponse.json({ ok: true, todoPath, created, skipped, createdIds });
}
