import { addTask, findByFingerprint } from '@/lib/taskStore';
import { collectGitChanges } from '@/lib/collectors/gitChanges';
import { collectOpenClawFailures } from '@/lib/collectors/openclawLogs';
import { collectOpenClawCronHealth } from '@/lib/collectors/openclawCron';
import { collectImportantEmails } from '@/lib/collectors/emailImportant';

export type IngestResult = {
  created: number;
  skipped: number;
  errors: number;
  createdIds: string[];
  notes: string[];
};

export async function runIngestion(opts?: { workspacePath?: string; logDir?: string }): Promise<IngestResult> {
  const notes: string[] = [];
  const createdIds: string[] = [];
  let created = 0;
  let skipped = 0;
  let errors = 0;

  const workspacePath = opts?.workspacePath ?? pathFromEnv('MISSION_CONTROL_WORKSPACE_PATH', '/home/jorune00/.openclaw/workspace');
  const logDir = opts?.logDir ?? '/tmp/openclaw';

  const candidates: Array<{ title: string; details: string; fingerprint: string; source: string }> = [];

  // git changes
  const git = await collectGitChanges(workspacePath);
  if (git) candidates.push({ ...git, source: 'git' });

  // openclaw cron list
  for (const c of await collectOpenClawCronHealth()) candidates.push({ ...c, source: 'openclaw-cron' });

  // openclaw logs
  for (const c of await collectOpenClawFailures(logDir)) candidates.push({ ...c, source: 'openclaw-logs' });

  // important email feed
  for (const c of await collectImportantEmails()) candidates.push({ ...c, source: 'email' });

  for (const c of candidates) {
    try {
      const existing = await findByFingerprint(c.fingerprint);
      if (existing) {
        skipped++;
        continue;
      }
      const t = await addTask({
        title: c.title,
        details: c.details,
        source: c.source,
        status: 'backlog',
        fingerprint: c.fingerprint,
      });
      created++;
      createdIds.push(t.id);
    } catch (e: any) {
      errors++;
      notes.push(`Error creating task for ${c.source}: ${String(e?.message ?? e)}`);
    }
  }

  return { created, skipped, errors, createdIds, notes };
}

function pathFromEnv(key: string, fallback: string): string {
  const v = process.env[key];
  return v && v.trim() ? v.trim() : fallback;
}
