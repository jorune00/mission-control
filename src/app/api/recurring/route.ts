import { NextResponse } from 'next/server';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

const pexecFile = promisify(execFile);

function safeJsonParse(s: string): any | null {
  try {
    return JSON.parse(s);
  } catch {
    return null;
  }
}

export async function GET() {
  // Best-effort: use `openclaw cron list` and return as text.
  // If JSON output exists in your version, we’ll switch to it.
  try {
    const { stdout, stderr } = await pexecFile('openclaw', ['cron', 'list']);
    const text = `${stdout}${stderr ? '\n' + stderr : ''}`.trim();

    // Try to parse if it looks like JSON
    const asJson = safeJsonParse(text);
    if (asJson) return NextResponse.json({ ok: true, mode: 'json', data: asJson });

    // Otherwise return raw lines
    const lines = text ? text.split('\n') : [];
    return NextResponse.json({ ok: true, mode: 'text', lines });
  } catch (e: any) {
    return NextResponse.json({ ok: false, error: String(e?.message ?? e) }, { status: 500 });
  }
}
