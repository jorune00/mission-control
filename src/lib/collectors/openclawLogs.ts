import fs from 'node:fs/promises';
import path from 'node:path';

export async function collectOpenClawFailures(logDir = '/tmp/openclaw'): Promise<Array<{ title: string; details: string; fingerprint: string }>> {
  const tasks: Array<{ title: string; details: string; fingerprint: string }> = [];
  let entries: string[] = [];
  try {
    entries = await fs.readdir(logDir);
  } catch {
    return tasks;
  }

  const candidates = entries
    .filter((f) => f.endsWith('.log') || f.endsWith('.txt') || f.includes('cron'))
    .map((f) => path.join(logDir, f));

  for (const file of candidates.slice(0, 50)) {
    try {
      const stat = await fs.stat(file);
      // Only consider "recent" files (last 48 hours) for MVP
      if (Date.now() - stat.mtimeMs > 48 * 3600 * 1000) continue;
      const content = await fs.readFile(file, 'utf8');
      const lines = content.split('\n');
      const bad = lines.filter((l) => /\b(error|failed|exception|traceback)\b/i.test(l));
      if (bad.length === 0) continue;

      const excerpt = bad.slice(-30).join('\n');
      const fingerprint = `openclawlog:${path.basename(file)}:${simpleHash(excerpt)}`;
      tasks.push({
        title: `Investigate OpenClaw error: ${path.basename(file)}`,
        details: `Found error-like lines in ${file}\n\n--- excerpt (last ${Math.min(30, bad.length)}) ---\n${excerpt}\n\nfingerprint:${fingerprint}`,
        fingerprint,
      });
    } catch {
      // ignore
    }
  }

  return tasks;
}

function simpleHash(s: string): string {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return h.toString(16);
}
