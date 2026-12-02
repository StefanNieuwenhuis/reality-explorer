---
name: implement-task
description: Plan, implement and verify one Reality Explorer GitHub issue through an approved pull request and CI results. Manual only.
argument-hint: "[task ID or issue number; default: next eligible]"
disable-model-invocation: true
---

Implement exactly one issue. `CLAUDE.md` governance always applies; this skill adds the procedure. Progress lives in GitHub, not in repository docs.

## Phases

1. **Select.** With an argument, use `gh issue view <id> --json number,title,body,state,labels,milestone`. Without one, run `node scripts/task/status.mjs --next` (the `executable:` line is the next executable task overall; `next Product` is informational; `product`/`automation` narrow to one track). Refuse Backlog issues, closed issues, and any task other than the executable one (or its track's next) unless the owner explicitly overrides. If `PROBLEMS` appear, stop.
2. **Inspect.** Read the issue, then only the code and `docs/` relevant to it. Use `graphify query` first if `graphify-out/graph.json` exists. Read the Next.js guide in `node_modules/next/dist/docs/` before Next.js code.
3. **Plan, then stop.** Present the plan (routine: under 250 words): branch name, files, approach, acceptance criteria, verification, proposed dependencies, open questions. Wait for owner approval. Do not edit before approval. The plan must list, as an explicit approval item, the Project status mutation "set <task ID> to In Progress" (skip it if the status already is In Progress and say so).
4. **Execute.** Plan approval gates are in `CLAUDE.md` section 5. Record the approved scope and acceptance criteria in the issue (`gh issue edit`) only if the issue lacks them or the plan refined them. In Progress mutation: look up IDs read-only (`gh project field-list 6 --owner StefanNieuwenhuis --format json`, `gh project item-list 6 --owner StefanNieuwenhuis --format json`), then `gh project item-edit` (permission prompt still applies). Never set Done; Done follows approved merge and closure only (`/close-task`). Work autonomously within scope; stop on the conditions in [lifecycle.md](lifecycle.md).
5. **Verify.** Follow [qa.md](qa.md).
6. **Report.** Deliver the completion report from [report.md](report.md). Stop at *Ready for acceptance*.
7. **Commit / push / PR.** Approval per `CLAUDE.md` section 5 (per action or bounded task-level). Commit message: Conventional Commits, `Refs: <task ID>` footer. PR body from `.github/pull_request_template.md`, including `Closes #N` from creation (merge, which needs acceptance, is what closes the issue). After an approved push, follow the CI procedure in [qa.md](qa.md).
8. **Review (on demand).** No mandatory AI review. Deterministic CI is the gate. Native `/code-review` and `/security-review` may be run when the owner asks. Sensitive changes (`.github/**`, `scripts/**`, `.claude/**`, dependencies, rulesets, secrets, permissions) need explicit owner authorization per `CLAUDE.md` section 5 and the checklist in [qa.md](qa.md).

## Autonomous remote mode (AUT-12)

Only when the user's prompt (e.g. a scheduled task) says `autonomous`. It is the same lifecycle with the plan gate replaced by the maintainer's `status:ready` label. Not enabled until the owner activates scheduling. Quality gates, scope control and the stop conditions in [lifecycle.md](lifecycle.md) are unchanged.

1. **Select.** `node scripts/task/status.mjs --eligible`. `eligible: none` → report and exit immediately. Any `PROBLEMS` or error → stop. Use REST only (`gh api` GET; no GraphQL, no Project mutation). Process at most 2 tasks per run, re-running `--eligible` before each. Never run if one session is already active (`slots: 0`).
2. **Claim.** `node scripts/task/claim.mjs <ID>` (atomic create-only push of a unique claim commit to `claude/<id>`, then remote read-back). Exit 3 → another session owns it: skip, never overwrite, delete or take over, even stale claims. After success: `git switch -c claude/<id> <sha>`, then add `agent:claimed` (`gh api -X POST repos/StefanNieuwenhuis/reality-explorer/issues/<N>/labels -f 'labels[]=agent:claimed'`), then re-run `--eligible` and stop if `outstanding > 5` or another active claim appeared (leave the claim; report).
3. **Implement** exactly the issue's recorded scope and acceptance criteria on `claude/<id>`. Commit (Conventional Commits, `Refs:` footer), push, open the PR (`Closes #N`, template). The ready label plus this mode authorizes only those operations for that task: no merge, no other branches, no dependency, `package.json`/config, `.github/**`, `.claude/**` or `scripts/**` change unless the issue scope names it.
4. **CI.** Follow qa.md. At most 2 correction cycles (a cycle = one fix commit pushed after failed checks). Then stop; label the issue `status:blocked`, remove nothing else, and report.
5. **Finish.** Leave a passing PR open for human review. Never merge, close the issue, or set Project status.
6. **Stop** on ambiguity, permission denial, a tool/subscription limit, or exhausted retries. Report what is claimed and why; do not release or delete a claim (the owner resolves it).

Handing off: after "TASK-ID accepted" (or equivalent), tell the owner to run `/close-task`.

Never: expand scope, change dependencies or `next.config.ts`/`tsconfig.json`/`eslint.config.mjs`/`package.json` without plan approval, mark a task Accepted or Completed yourself, edit `docs/ROADMAP.md`, `docs/BACKLOG.md` or the retired `docs/SESSION_LOG.md`.
