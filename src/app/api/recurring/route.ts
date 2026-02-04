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

function splitCols(line: string): string[] {
  // openclaw cron list is a table; columns are separated by 2+ spaces
  return line.trim().split(/\s{2,}/g).map((s) => s.trim());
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

    const header = splitCols(lines[headerIdx]).map((h) => h.toLowerCase());
    const col = (key: string) => header.findIndex((h) => h === key);

    const iName = col('name');
    const iSchedule = col('schedule');
    const iNext = col('next');
    const iLast = col('last');
    const iStatus = col('status');

    const rows: CronRow[] = [];
    for (const l of lines.slice(headerIdx + 1)) {
      if (/^[-=]{3,}$/.test(l.trim())) continue;
      const cols = splitCols(l);
      if (cols.length < 5) continue;

      const pick = (i: number) => (i >= 0 && i < cols.length ? cols[i] : '');
      const name = pick(iName);
      const schedule = pick(iSchedule);
      const next = pick(iNext);
      const last = pick(iLast);
      const status = pick(iStatus);

      if (!name && !schedule) continue;
      rows.push({ name, schedule, next, last, status });
    }

    return NextResponse.json({ ok: true, rows });
  } catch (e: any) {
    return NextResponse.json({ ok: false, error: String(e?.message ?? e) }, { status: 500 });
  }
}
