'use client';

import Board from '@/components/Board';

async function post(path: string) {
  const res = await fetch(path, { method: 'POST' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export default function HomePage() {
  return (
    <main style={{ padding: 16 }}>
      <header style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 12 }}>
        <div>
          <h1 style={{ margin: 0 }}>Mission Control</h1>
          <p style={{ margin: '6px 0 0', color: '#9aa4b2' }}>Kanban for OpenClaw + Tuvok • America/Chicago</p>
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
          <button
            onClick={async () => {
              await post('/api/import/todo');
              window.location.reload();
            }}
            style={{ padding: '8px 10px', border: '1px solid #223043', borderRadius: 10, background: '#0f1620', color: '#e6edf3', fontSize: 12 }}
            title="Import tasks from TODO.md into the Human board"
          >
            Import TODO.md
          </button>
          <button
            onClick={async () => {
              await post('/api/export/todo');
              alert('Exported current DB tasks to TODO.md');
            }}
            style={{ padding: '8px 10px', border: '1px solid #223043', borderRadius: 10, background: '#0f1620', color: '#e6edf3', fontSize: 12 }}
            title="Export tasks back into TODO.md"
          >
            Export TODO.md
          </button>
          <a href="/api/ingest" style={{ fontSize: 12, color: '#7aa2ff' }}>
            Run ingestion now
          </a>
        </div>
      </header>
      <hr style={{ margin: '16px 0' }} />
      <Board />
      <footer style={{ marginTop: 18, color: '#748094', fontSize: 12 }}>
        Storage: SQLite (mission-control/data) • Import/Export: TODO.md • Collectors: OpenClaw/Git/Email
      </footer>
    </main>
  );
}
