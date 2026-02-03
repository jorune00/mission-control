import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

const pexecFile = promisify(execFile);

export async function collectOpenClawCronHealth(): Promise<Array<{ title: string; details: string; fingerprint: string }>> {
  // MVP: call `openclaw cron list` and look for obvious failure markers.
  // If OpenClaw supports a structured format later, swap this out.
  try {
    const { stdout, stderr } = await pexecFile('openclaw', ['cron', 'list']);
    const text = `${stdout}\n${stderr ?? ''}`.trim();
    if (!text) return [];

    const lines = text.split('\n');
    const suspicious = lines.filter((l) => /\b(fail|error|miss|dead|stopped)\b/i.test(l));
    if (suspicious.length === 0) return [];

    const fingerprint = `openclawcron:${hash(suspicious.join('\n'))}`;
    return [
      {
        title: 'OpenClaw cron alert(s) detected',
        details: [
          'openclaw cron list output contained suspicious lines:',
          '',
          ...suspicious.map((l) => `  ${l}`),
          '',
          `fingerprint:${fingerprint}`,
        ].join('\n'),
        fingerprint,
      },
    ];
  } catch (e: any) {
    const fingerprint = `openclawcron:execerror:${Date.now()}`;
    return [
      {
        title: 'OpenClaw cron collector error',
        details: `Failed to run: openclaw cron list\n\n${String(e?.message ?? e)}\n\nfingerprint:${fingerprint}`,
        fingerprint,
      },
    ];
  }
}

function hash(s: string): string {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(16);
}
