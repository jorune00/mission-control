import Board from '@/components/Board';

export default function HomePage() {
  return (
    <main style={{ padding: 16 }}>
      <header style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 12 }}>
        <div>
          <h1 style={{ margin: 0 }}>Mission Control</h1>
          <p style={{ margin: '6px 0 0', color: '#555' }}>
            Kanban for OpenClaw + Tuvok • America/Chicago
          </p>
        </div>
        <a href="/api/ingest" style={{ fontSize: 14 }}>
          Run ingestion now
        </a>
      </header>
      <hr style={{ margin: '16px 0' }} />
      <Board />
      <footer style={{ marginTop: 18, color: '#666', fontSize: 12 }}>
        Storage: TODO.md (workspace root). Collector: scripts/collector.ts
      </footer>
    </main>
  );
}
