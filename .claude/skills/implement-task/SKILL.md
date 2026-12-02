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
8. **Review.** When all applicable checks except `Review` pass on the PR's final HEAD (`gh pr checks`, excluding `Review`), run `/review-task <PR>` (independent, read-only; verdict bound to that SHA). Fix findings within scope (max two correction and re-review cycles, then escalate); each push needs approval and stales the verdict. Acceptance should not be requested while a critical, high or material medium finding is open. Details: `.claude/skills/review-task/SKILL.md`.

Handing off: after "TASK-ID accepted" (or equivalent), tell the owner to run `/close-task`.

Never: expand scope, change dependencies or `next.config.ts`/`tsconfig.json`/`eslint.config.mjs`/`package.json` without plan approval, mark a task Accepted or Completed yourself, edit `docs/ROADMAP.md`, `docs/BACKLOG.md` or the retired `docs/SESSION_LOG.md`.
