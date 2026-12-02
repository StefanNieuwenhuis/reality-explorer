# Completion report

Routine tasks: under 400 words, keeping all verification and risk information.

```
## Task report — <Task ID> — <title>
Status: <lifecycle state> (Blocked / Partially complete if applicable)
Branch: <name>

Summary: <one or two sentences>

Acceptance criteria:
- <criterion> — Pass / Fail / Not verified (<evidence>)

Changes:
- <path> — <what and why>

Verification:
- Local: targeted checks run — pass / fail / not run (comprehensive checks deferred to CI)
- CI: <check results for the PR HEAD, or "not yet pushed">
- Manual: <checks performed>

Human verification required: <exact actions, or "None">
Scientific review: <claims, sources, evidence classes, or "N/A">
Dependencies/config: <None, or approved changes>
Deviations from plan: <None, or what and why>
Issues/blockers: <None, or list>
Backlog candidates: <None, or BL proposals>
Proposed doc updates: <issue update / ADR, or "None">
Git status: <modified/untracked files; nothing committed unless approved>
Suggested commit: <type(scope): description>
Command Center handoff: <task ID, status, outcome, verification, next task>
Next action: <exact next task ID>
```
