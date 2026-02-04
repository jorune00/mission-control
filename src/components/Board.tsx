'use client';

import { useEffect, useMemo, useState } from 'react';

type Status = 'backlog' | 'in_progress' | 'review' | 'done';

type Task = {
  id: string;
  title: string;
  status: Status;
  createdAt: string;
  updatedAt: string;
  source?: string;
  details?: string;
};

type CronRow = {
  name: string;
  schedule: string;
  next: string;
  last: string;
  status: string;
};

const COLUMNS: Array<{ key: Status; label: string }> = [
  { key: 'backlog', label: 'Backlog' },
  { key: 'in_progress', label: 'In Progress' },
  { key: 'review', label: 'Review' },
  { key: 'done', label: 'Done' },
];

async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(path, {
    ...init,
    headers: { 'content-type': 'application/json', ...(init?.headers ?? {}) },
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export default function Board() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [recurring, setRecurring] = useState<CronRow[]>([]);
  const [todoImportTried, setTodoImportTried] = useState(false);
  const [title, setTitle] = useState('');
  const [details, setDetails] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);

  const [showSystem, setShowSystem] = useState(false);

  const { groupedHuman, alertsList } = useMemo(() => {
    const base: Record<Status, Task[]> = { backlog: [], in_progress: [], review: [], done: [] };
    const human: Record<Status, Task[]> = { backlog: [], in_progress: [], review: [], done: [] };
    const alerts: Task[] = [];

    const isSystem = (t: Task) => !!(t.source && t.source !== 'manual');

    for (const t of tasks) {
      base[t.status].push(t);
      if (isSystem(t)) alerts.push(t);
      else human[t.status].push(t);
    }

    const sortGroups = (m: Record<Status, Task[]>) => {
      for (const k of Object.keys(m) as Status[]) m[k].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    };
    sortGroups(base);
    sortGroups(human);

    alerts.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));

    return { groupedHuman: human, alertsList: alerts };
  }, [tasks]);

  async function refresh() {
    setLoading(true);
    setError(null);
    try {
      const data = await api<{ tasks: Task[] }>('/api/tasks');
      setTasks(data.tasks);

      // If there are no human/manual tasks yet, import TODO.md once
      const hasHuman = data.tasks.some((t) => !t.source || t.source === 'manual');
      if (!hasHuman && !todoImportTried) {
        setTodoImportTried(true);
        try {
          await api('/api/import/todo', { method: 'POST' });
          const after = await api<{ tasks: Task[] }>('/api/tasks');
          setTasks(after.tasks);
        } catch {
          // ignore
        }
      }

      // recurring (cron jobs)
      const r = await fetch('/api/recurring');
      if (r.ok) {
        const j: any = await r.json();
        if (Array.isArray(j?.rows)) setRecurring(j.rows);
        else setRecurring([]);
      } else {
        setRecurring([]);
      }
    } catch (e: any) {
      setError(e?.message ?? String(e));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    refresh();
  }, []);

  async function addTask() {
    if (!title.trim()) return;
    const payload = { title: title.trim(), details: details.trim() || undefined };
    setTitle('');
    setDetails('');
    await api('/api/tasks', { method: 'POST', body: JSON.stringify(payload) });
    await refresh();
  }

  async function moveTask(id: string, status: Status) {
    await api(`/api/tasks/${id}`, { method: 'PATCH', body: JSON.stringify({ status }) });
    await refresh();
  }

  async function toggleDone(t: Task) {
    const next: Status = t.status === 'done' ? 'backlog' : 'done';
    await moveTask(t.id, next);
  }

  return (
    <section>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: 8, maxWidth: 1100 }}>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="New task title…"
            style={{ flex: '1 1 380px', padding: 10, border: '1px solid #223043', borderRadius: 8 }}
          />
          <button
            onClick={addTask}
            style={{ padding: '10px 14px', border: '1px solid #223043', borderRadius: 8, background: '#111827', color: '#e6edf3' }}
          >
            Add
          </button>
          <button
            onClick={refresh}
            style={{ padding: '10px 14px', border: '1px solid #223043', borderRadius: 8, background: '#0f1620', color: '#e6edf3' }}
          >
            Refresh
          </button>
          <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 12, color: '#9aa4b2', marginLeft: 4 }}>
            <input type="checkbox" checked={showSystem} onChange={(e) => setShowSystem(e.target.checked)} />
            Show alerts panel
          </label>
        </div>
        <textarea
          value={details}
          onChange={(e) => setDetails(e.target.value)}
          placeholder="Optional details/context…"
          rows={3}
          style={{ padding: 10, border: '1px solid #223043', borderRadius: 8, fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace' }}
        />
      </div>

      {error ? (
        <p style={{ color: '#ff6b6b' }}>Error: {error}</p>
      ) : null}

      {loading ? <p style={{ color: '#9aa4b2' }}>Loading…</p> : null}

      <div style={{ marginTop: 14, border: '1px solid #223043', borderRadius: 12, padding: 10, background: '#0f1620' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
          <div style={{ fontWeight: 700 }}>Recurring (cron jobs)</div>
          <div style={{ fontSize: 12, color: '#9aa4b2' }}>name • schedule • next • last • status</div>
        </div>

        {recurring.length ? (
          <div style={{ overflowX: 'auto', marginTop: 8 }}>
            <table style={{ width: '100%', tableLayout: 'fixed', borderCollapse: 'separate', borderSpacing: 0, fontSize: 12, color: '#cbd5e1' }}>
              <thead>
                <tr>
                  {['Name', 'Schedule', 'Next', 'Last', 'Status'].map((h) => (
                    <th
                      key={h}
                      style={{
                        textAlign: 'left',
                        padding: '8px 10px',
                        borderBottom: '1px solid #223043',
                        color: '#9aa4b2',
                        fontWeight: 700,
                        width: h === 'Name' ? '50%' : h === 'Schedule' ? '24%' : h === 'Status' ? '10%' : '8%',
                      }}
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {recurring.map((r, idx) => (
                  <tr key={idx}>
                    <td style={{ padding: '8px 10px', borderBottom: '1px solid rgba(34,48,67,0.6)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{r.name}</td>
                    <td style={{ padding: '8px 10px', borderBottom: '1px solid rgba(34,48,67,0.6)' }}>{r.schedule}</td>
                    <td style={{ padding: '8px 10px', borderBottom: '1px solid rgba(34,48,67,0.6)' }}>{r.next}</td>
                    <td style={{ padding: '8px 10px', borderBottom: '1px solid rgba(34,48,67,0.6)' }}>{r.last}</td>
                    <td style={{ padding: '8px 10px', borderBottom: '1px solid rgba(34,48,67,0.6)' }}>{r.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div style={{ marginTop: 8, fontSize: 12, color: '#9aa4b2' }}>No recurring jobs found.</div>
        )}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(220px, 1fr))', gap: 12, marginTop: 16 }}>
        {COLUMNS.map((c) => (
          <div key={c.key} style={{ border: '1px solid #223043', borderRadius: 12, padding: 10, background: '#0f1620', minHeight: 520 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
              <h2 style={{ margin: 0, fontSize: 16 }}>{c.label}</h2>
              <span style={{ fontSize: 12, color: '#9aa4b2' }}>{groupedHuman[c.key].length}</span>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 10 }}>
              {groupedHuman[c.key].map((t) => {
                const isOpen = openId === t.id;
                return (
                  <div key={t.id} style={{ border: '1px solid #223043', borderRadius: 12, padding: 12, background: '#0b0f14' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, alignItems: 'flex-start' }}>
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontWeight: 650, lineHeight: 1.25, overflow: 'hidden', textOverflow: 'ellipsis' }}>{t.title}</div>
                        <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginTop: 6, flexWrap: 'wrap' }}>
                          {t.source ? (
                            <span
                              style={{
                                fontSize: 11,
                                color: '#cbd5e1',
                                border: '1px solid #223043',
                                background: '#0f1620',
                                padding: '2px 6px',
                                borderRadius: 999,
                              }}
                            >
                              {t.source}
                            </span>
                          ) : null}
                          <span style={{ fontSize: 11, color: '#748094' }}>
                            {new Date(t.updatedAt).toLocaleString('en-US', { timeZone: 'America/Chicago' })}
                          </span>
                        </div>
                        {t.details ? (
                          <div style={{ marginTop: 8, fontSize: 12, color: '#9aa4b2', overflow: 'hidden', display: '-webkit-box', WebkitLineClamp: 2 as any, WebkitBoxOrient: 'vertical' as any }}>
                            {t.details.replace(/\s+/g, ' ').trim()}
                          </div>
                        ) : null}
                      </div>

                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                        {t.details ? (
                          <button
                            onClick={() => setOpenId(isOpen ? null : t.id)}
                            style={{ border: '1px solid #223043', borderRadius: 10, background: '#0f1620', color: '#e6edf3', padding: '6px 10px', fontSize: 12 }}
                          >
                            {isOpen ? 'Hide' : 'Details'}
                          </button>
                        ) : null}
                        <button
                          onClick={() => toggleDone(t)}
                          style={{ border: '1px solid #223043', borderRadius: 10, background: '#0f1620', color: '#e6edf3', padding: '6px 10px', fontSize: 12 }}
                          title={t.status === 'done' ? 'Mark not done' : 'Mark done'}
                        >
                          {t.status === 'done' ? '↩︎' : '✓'}
                        </button>
                      </div>
                    </div>

                    {isOpen && t.details ? (
                      <pre
                        style={{
                          whiteSpace: 'pre-wrap',
                          margin: '10px 0 0',
                          fontSize: 12,
                          color: '#cbd5e1',
                          background: '#0f1620',
                          border: '1px solid #223043',
                          borderRadius: 10,
                          padding: 10,
                          maxHeight: 260,
                          overflow: 'auto',
                        }}
                      >
                        {t.details}
                      </pre>
                    ) : null}

                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 10 }}>
                      {COLUMNS.filter((x) => x.key !== t.status).map((x) => (
                        <button
                          key={x.key}
                          onClick={() => moveTask(t.id, x.key)}
                          style={{ border: '1px solid #223043', borderRadius: 10, background: '#0f1620', color: '#e6edf3', padding: '6px 10px', fontSize: 12 }}
                        >
                          Move → {x.label}
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      <div style={{ marginTop: 18 }}>
        <div style={{ fontWeight: 800, marginBottom: 8 }}>Alerts (system-generated)</div>
        <div style={{ fontSize: 12, color: '#9aa4b2', marginBottom: 12 }}>
          From collectors (openclaw logs/cron, git, email). These are separate from your normal task list.
        </div>

        {!showSystem ? (
          <div style={{ fontSize: 12, color: '#9aa4b2' }}>Alerts panel hidden (toggle “Show alerts panel” to view).</div>
        ) : (
        <div style={{ border: '1px solid #223043', borderRadius: 12, padding: 10, background: '#0b0f14' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
            <div style={{ fontWeight: 700 }}>Alerts</div>
            <span style={{ fontSize: 12, color: '#9aa4b2' }}>{alertsList.length}</span>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 10 }}>
            {alertsList.map((t) => {
              const isOpen = openId === t.id;
              return (
                <div key={t.id} style={{ border: '1px solid #223043', borderRadius: 12, padding: 12, background: '#070a0f' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, alignItems: 'flex-start' }}>
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontWeight: 650, lineHeight: 1.25, overflow: 'hidden', textOverflow: 'ellipsis' }}>{t.title}</div>
                      <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginTop: 6, flexWrap: 'wrap' }}>
                        {t.source ? (
                          <span
                            style={{
                              fontSize: 11,
                              color: '#cbd5e1',
                              border: '1px solid #223043',
                              background: '#0f1620',
                              padding: '2px 6px',
                              borderRadius: 999,
                            }}
                          >
                            {t.source}
                          </span>
                        ) : null}
                        <span style={{ fontSize: 11, color: '#748094' }}>
                          {new Date(t.updatedAt).toLocaleString('en-US', { timeZone: 'America/Chicago' })}
                        </span>
                        <span style={{ fontSize: 11, color: '#9aa4b2' }}>status: {t.status}</span>
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                      {t.details ? (
                        <button
                          onClick={() => setOpenId(isOpen ? null : t.id)}
                          style={{ border: '1px solid #223043', borderRadius: 10, background: '#0f1620', color: '#e6edf3', padding: '6px 10px', fontSize: 12 }}
                        >
                          {isOpen ? 'Hide' : 'Details'}
                        </button>
                      ) : null}
                    </div>
                  </div>
                  {isOpen && t.details ? (
                    <pre
                      style={{
                        whiteSpace: 'pre-wrap',
                        margin: '10px 0 0',
                        fontSize: 12,
                        color: '#cbd5e1',
                        background: '#0f1620',
                        border: '1px solid #223043',
                        borderRadius: 10,
                        padding: 10,
                        maxHeight: 260,
                        overflow: 'auto',
                      }}
                    >
                      {t.details}
                    </pre>
                  ) : null}
                </div>
              );
            })}
          </div>
        </div>
        )}
      </div>
    </section>
  );
}
