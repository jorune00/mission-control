import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

const pexecFile = promisify(execFile);

export async function collectGitChanges(repoPath: string): Promise<{ title: string; details: string; fingerprint: string } | null> {
  try {
    const { stdout } = await pexecFile('git', ['-C', repoPath, 'status', '--porcelain=v1']);
    const lines = stdout
      .split('\n')
      .map((l) => l.trimEnd())
      .filter(Boolean);
    if (lines.length === 0) return null;

    const fingerprint = `git:${hash(lines.join('\n'))}`;
    const details = [
      `Detected git working tree changes in ${repoPath}`,
      '',
      'git status --porcelain:',
      ...lines.map((l) => `  ${l}`),
      '',
      `fingerprint:${fingerprint}`,
    ].join('\n');

    return {
      title: `Review git changes (${lines.length} file${lines.length === 1 ? '' : 's'})`,
      details,
      fingerprint,
    };
  } catch (e: any) {
    return {
      title: 'Git changes collector error',
      details: `Failed to run git status in ${repoPath}\n\n${String(e?.message ?? e)}`,
      fingerprint: `git:error:${Date.now()}`,
    };
  }
}

function hash(s: string): string {
  // tiny non-crypto hash
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(16);
}
