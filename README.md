# Mission Control (MVP)

Goal: a local single-user Kanban board + activity feed to track Tuvok/OpenClaw tasks.

Planned features (MVP):
- Kanban columns: Inbox / Next / Waiting / Done
- Add tasks from the UI
- Auto-create tasks from:
  - OpenClaw cron failures/alerts
  - Important Gmail messages (tuvok.assistant@gmail.com)
  - Git changes in this workspace
- Local-only, bind to 127.0.0.1 by default

Build in progress (see sub-agent run `mission-control-mvp`).
