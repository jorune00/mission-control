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

type CronListJson = {
  jobs: Array<{
    id: string;
    name?: string;
    schedule: any;
    state?: {
      lastRunAtMs?: number;
      nextRunAtMs?: number;
      lastStatus?: string;
    };
  }>;
};

function fmtWhen(ms?: number): string {
  if (!ms) return '-';
  const d = new Date(ms);
  // keep it compact and sortable
  return d.toISOString().replace('T', ' ').replace(/:\d\d\.\d\d\dZ$/, 'Z');
}

function fmtSchedule(s: any): string {
  if (!s || typeof s !== 'object') return '';
  if (s.kind === 'at') return `at ${fmtWhen(s.atMs)}`;
  if (s.kind === 'every') return `every ${Math.round((s.everyMs ?? 0) / 60000)}m`;
  if (s.kind === 'cron') return `cron ${s.expr}${s.tz ? ` @ ${s.tz}` : ''}`;
  return String(s.kind ?? '');
}

export async function GET() {
  try {
    const { stdout } = await pexecFile('openclaw', ['cron', 'list', '--json']);
    const data = JSON.parse(stdout) as CronListJson;

    const rows: CronRow[] = (data.jobs ?? []).map((j) => ({
      name: j.name ?? j.id,
      schedule: fmtSchedule(j.schedule),
      next: fmtWhen(j.state?.nextRunAtMs),
      last: fmtWhen(j.state?.lastRunAtMs),
      status: j.state?.lastStatus ?? '-',
    }));

    return NextResponse.json({ ok: true, rows });
  } catch (e: any) {
    return NextResponse.json({ ok: false, error: String(e?.message ?? e) }, { status: 500 });
  }
}
