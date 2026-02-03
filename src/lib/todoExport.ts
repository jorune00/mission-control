import fs from 'node:fs/promises';
import path from 'node:path';
import { listTasks } from '@/lib/taskStore';

const BEGIN = '<!-- MISSION_CONTROL:TASKS:BEGIN -->';
const END = '<!-- MISSION_CONTROL:TASKS:END -->';

function ensureContainer(md: string): string {
  if (md.includes(BEGIN) && md.includes(END)) return md;
  const block = [
    '# TODO',
    '',
    '> Exported by Mission Control (SQLite-first). You can edit titles, but keep the JSON comments intact.',
    '',
    BEGIN,
    '<!-- tasks: [] -->',
    END,
    '',
  ].join('\n');

  if (!md.trim()) return block;
  return `${md.trimEnd()}\n\n${block}`;
}

export async function exportToTodoMd(todoPath: string): Promise<{ count: number }>{
  let md = '';
  try {
    md = await fs.readFile(todoPath, 'utf8');
  } catch {
    md = '';
  }
  md = ensureContainer(md);

  const beginIdx = md.indexOf(BEGIN);
  const endIdx = md.indexOf(END);
  const prelude = md.slice(0, beginIdx + BEGIN.length);
  const epilogue = md.slice(endIdx);

  const tasks = await listTasks();
  const json = JSON.stringify(tasks, null, 2);
  const between = `\n<!-- tasks: ${json} -->\n`;
  const rebuilt = `${prelude}${between}${epilogue}`;

  await fs.mkdir(path.dirname(todoPath), { recursive: true });
  await fs.writeFile(todoPath, rebuilt, 'utf8');
  return { count: tasks.length };
}
