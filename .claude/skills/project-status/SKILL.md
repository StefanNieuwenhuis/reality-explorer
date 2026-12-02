---
name: project-status
description: Show concise Reality Explorer progress and the next eligible task from GitHub Project #6. Use for project status, progress, "what is next" or weekly/milestone summaries.
argument-hint: "[next | automation | week]"
model: haiku
---

Read-only. GitHub Issues and Project #6 are authoritative (ADR-013).

1. Run the one matching command and print its output verbatim, nothing more:
   - no argument or `week`: `node scripts/task/status.mjs` (progress per track, executable task overall, per-milestone counts)
   - `next`: `node scripts/task/status.mjs --next`
   - `automation`: `node scripts/task/status.mjs --next automation`
2. If the output contains `PROBLEMS` or `blocked`, state the problem and stop. Never pick a task by guessing.
3. End with one recommendation line naming the `executable:` task (never the `next Product` line; it is informational only). Optionally add its issue number (`gh issue view <n> --json number,url`).

Rules: Backlog items are never selected. Product progress counts only the Product track. Do not mutate issues or the Project. To start work, tell the owner to run `/implement-task`.
