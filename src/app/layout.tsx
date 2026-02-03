import type { ReactNode } from 'react';
import './globals.css';

export const metadata = {
  title: 'Mission Control',
  description: 'Kanban board for OpenClaw + Tuvok',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body style={{ margin: 0, fontFamily: 'ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Helvetica, Arial' }}>
        {children}
      </body>
    </html>
  );
}

