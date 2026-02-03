import fs from 'node:fs/promises';

export type EmailItem = {
  id: string;
  subject: string;
  from?: string;
  receivedAt?: string;
  importance?: 'low' | 'normal' | 'high';
  snippet?: string;
};

/**
 * MVP email ingestion:
 * - If MISSION_CONTROL_EMAIL_FEED is set, read JSON array of EmailItem.
 * - Filter for items where importance === 'high' OR subject contains "important".
 *
 * This avoids hardcoding credentials. Later: implement IMAP/OAuth.
 */
export async function collectImportantEmails(): Promise<Array<{ title: string; details: string; fingerprint: string }>> {
  const feedPath = process.env.MISSION_CONTROL_EMAIL_FEED;
  if (!feedPath) return [];

  let raw = '';
  try {
    raw = await fs.readFile(feedPath, 'utf8');
  } catch {
    return [];
  }

  let items: EmailItem[] = [];
  try {
    items = JSON.parse(raw);
  } catch {
    return [];
  }

  const important = items.filter(
    (m) => m.importance === 'high' || /\bimportant\b/i.test(m.subject ?? '')
  );

  return important.map((m) => {
    const fingerprint = `email:${m.id}`;
    const details = [
      'Important email detected',
      `subject: ${m.subject}`,
      m.from ? `from: ${m.from}` : '',
      m.receivedAt ? `receivedAt: ${m.receivedAt}` : '',
      m.snippet ? `snippet: ${m.snippet}` : '',
      '',
      `fingerprint:${fingerprint}`,
    ]
      .filter(Boolean)
      .join('\n');

    return {
      title: `Email: ${m.subject}`,
      details,
      fingerprint,
    };
  });
}
