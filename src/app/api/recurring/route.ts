import { NextResponse } from 'next/server';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

const pexecFile = promisify(execFile);

type CronRow = {
  name: string;
  schedule: string;
  next: string;
  last: string;
  status: string;
};

function findColStarts(headerLine: string, labels: string[]): Record<string, number> {
  const out: Record<string, number> = {};
  const lower = headerLine.toLowerCase();
  for (const l of labels) {
    const i = lower.indexOf(l.toLowerCase());
    out[l] = i;
  }
  return out;
}

function slice(line: string, start: number, end?: number): string {
  if (start < 0) return '';
  const s = line.slice(start, end === undefined ? undefined : Math.max(start, end));
  return s.trim();
}

export async function GET() {
  try {
    const { stdout, stderr } = await pexecFile('openclaw', ['cron', 'list']);
    const text = `${stdout}${stderr ? '\n' + stderr : ''}`.trim();
    if (!text) return NextResponse.json({ ok: true, rows: [] as CronRow[] });

    const lines = text.split('\n').filter((l) => l.trim());
    const headerIdx = lines.findIndex((l) => /\bname\b/i.test(l) && /\bschedule\b/i.test(l));

    // If we can’t find a header, just return nothing rather than raw noise.
    if (headerIdx === -1) return NextResponse.json({ ok: true, rows: [] as CronRow[] });

    const headerLine = lines[headerIdx];
    const starts = findColStarts(headerLine, ['Name', 'Schedule', 'Next', 'Last', 'Status', 'Target']);

    const sName = starts['Name'];
    const sSchedule = starts['Schedule'];
    const sNext = starts['Next'];
    const sLast = starts['Last'];
    const sStatus = starts['Status'];
    const sTarget = starts['Target'];

    // If any required column is missing, bail out cleanly.
    if ([sName, sSchedule, sNext, sLast, sStatus, sTarget].some((n) => n < 0)) {
      return NextResponse.json({ ok: true, rows: [] as CronRow[] });
    }

    const rows: CronRow[] = [];
    for (const l of lines.slice(headerIdx + 1)) {
      const trimmed = l.trim();
      if (!trimmed) continue;
      if (/^[-=]{3,}$/.test(trimmed)) continue;

      // Fixed-width slice by header column start positions.
      const name = slice(l, sName, sSchedule);
      const schedule = slice(l, sSchedule, sNext);
      const next = slice(l, sNext, sLast);
      const last = slice(l, sLast, sStatus);
      const status = slice(l, sStatus, sTarget);

      if (!name && !schedule) continue;
      rows.push({ name, schedule, next, last, status });
    }

    return NextResponse.json({ ok: true, rows });
  } catch (e: any) {
    return NextResponse.json({ ok: false, error: String(e?.message ?? e) }, { status: 500 });
  }
}
