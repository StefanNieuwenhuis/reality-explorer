# Task lifecycle and execution

| State | Entered when |
|-------|--------------|
| Planned | Owner confirms the task ID; Claude inspects relevant code and documents and presents a plan (routine tasks: under 250 words): branch name, files, approach, acceptance criteria, verification, any proposed dependencies, open questions. |
| In progress | Owner approves the plan. Claude creates the proposed local task branch from `main` and executes autonomously. |
| In verification | Implementation is finished. Claude runs the QA checks; after an approved push, inspects CI and fixes failures within scope. |
| Ready for acceptance | Verification passes. Claude delivers the completion report. |
| Accepted | Owner states "TASK-ID accepted" or an equivalent explicit, unambiguous acceptance. |
| Completed | All required CI checks pass on the final PR HEAD and the PR is merged into `main` with approval (see `/close-task`). |

Approval gates and bounded authorizations: `CLAUDE.md` section 5. Never report a task as Accepted or Completed before its conditions hold.

## Autonomous execution

Within the approved scope, without asking again: inspect code, create and modify planned files, run checks, diagnose errors, fix defects and make minor implementation adjustments. Stop and ask only when:

- the approved scope must change;
- an architectural decision must change;
- a dependency must be added, removed or upgraded;
- a destructive or security-sensitive operation is required;
- a significant ambiguity or blocker remains unresolved;
- a commit, push, merge, release or deployment is required.

Record meaningful deviations in the completion report. Tool permission controls always apply.

## Scope control

Implement only the task's acceptance criteria. No unrelated refactors or cleanups. Do not change `next.config.ts`, `tsconfig.json`, `eslint.config.mjs` or `package.json` unless the approved plan includes it. Propose new ideas as BL-XXX backlog items (new `track:backlog` issues, with owner approval) and new ADRs via the template in `docs/DECISIONS.md`, with owner approval.

## Documentation at acceptance

Evidence lives in the issue, PR and CI; `docs/SESSION_LOG.md` is retired. A closing comment is optional, only for information not already in the PR. `Closes #N` in the PR closes the issue on merge. Change `docs/DECISIONS.md`, `docs/DESIGN_SYSTEM.md` and `docs/SCIENTIFIC_STANDARDS.md` only with approval. Never edit documentation as a side effect.

## Definition of done

A task is Completed only when:

1. Every acceptance criterion passes and nothing outside scope changed.
2. Remaining manual checks are completed.
3. Owner acceptance is recorded.
4. Required documentation changes within scope are made.
5. All required CI checks pass on the final PR HEAD.
6. The approved changes are merged into `main`.

## Git details

- Branch: Conventional Branch 1.1.0. Prefixes `feat/`, `fix/`, `chore/`, `hotfix/`, `release/`; `claude/` permitted for AI-agent attribution. Lowercase, hyphen-separated, concise; include the lowercase task ID for roadmap tasks. Examples: `feat/w02-t04-website-routes`, `chore/configure-claude-code`, `release/v1.0.0`.
- Commits: Conventional Commits 1.0.0, `type(optional-scope): description`. Types: feat, fix, docs, refactor, test, chore, perf, style, ci, build, revert. Imperative, concise; `!` or `BREAKING CHANGE:` footer when applicable; task ID in a footer when useful (e.g. `Refs: W02-T04`). Keep commits logically focused.
- Git approvals follow `CLAUDE.md` section 5. Never merge a branch with failed required checks.
- No GitFlow, Git hooks, commitlint, Husky or other validation dependencies without separate approval.
- Cloud sessions: `gh pr` and GraphQL are unavailable. Use REST with an explicit method and the exact-case repository path, e.g. `gh api -X GET repos/StefanNieuwenhuis/reality-explorer/pulls/N`, `gh api -X POST repos/StefanNieuwenhuis/reality-explorer/pulls -f ...`, `gh api -X PATCH repos/StefanNieuwenhuis/reality-explorer/pulls/N -F body=@file`. No cloud merge route exists; the owner merges. Cancelled code-scanning (CodeQL) runs cannot be re-run through the API: push a real change or re-run from the Actions UI, never an empty commit.
