---
name: close-task
description: After owner acceptance, verify final checks on the exact PR HEAD, run the approved merge for one task's pull request, and verify post-merge state. Manual only.
argument-hint: "<PR number or task ID>"
disable-model-invocation: true
---

Run only after the owner has accepted the task ("TASK-ID accepted" or an equivalent explicit, unambiguous statement). Never infer acceptance. Approval gates and bounded authorizations: `CLAUDE.md` section 5.

1. **Confirm acceptance and authorization.** If this conversation lacks acceptance, ask for it. Acceptance may already include merge authorization ("TASK-ID accepted; merge approved"); otherwise ask for merge approval at step 4.
2. **Inspect.** `gh pr view <n> --json number,state,mergeable,isDraft,headRefName,baseRefName,headRefOid,closingIssuesReferences`. Branch must be a task branch targeting `main`; the PR must contain `Closes #N` for the task's issue. Record the full `headRefOid`.
3. **Final checks.** `gh pr checks <n> --json name,bucket,state,link` (native; latest run per check, so superseded runs drop out) must show every check with bucket `pass`; `fail`, `cancel` and `pending` block, and a required check missing from the list blocks (`gh pr checks <n> --required` shows the required ones). Each `skipping` entry (skipped or neutral) needs a stated reason it is inapplicable or acceptable, and owner agreement for neutral. No fixed check list. `gh pr checks <n>`; confirm the runs are for that exact `headRefOid` (`gh run list --commit <full-sha>`). All required checks must pass; fetch logs only for failures. Never merge with failed or pending required checks or a HEAD that differs from the verified one. Also require a current review verdict: `gh pr view <n> --json headRefOid,comments | jq -f .claude/skills/review-task/verdict.jq --arg owner <repo owner login>` must report `mergeable:true` for the same `headRefOid` being merged. `NONE` (missing or stale after a HEAD change), `BLOCK` or `escalate` means do not merge: run `/review-task` or escalate to the owner.
4. **Merge.** Show PR number, full HEAD SHA, check results and merge method. Merge only with approval covering it (step 1 or explicit now): `gh pr merge <n> --merge --match-head-commit <full-sha>`. Do not delete branches unless approved. A closing comment is optional, only for information not already in the PR.
5. **After merge.** Verify and report: merge commit (full hash); CI on `main` for that commit (`gh run list --branch main --commit <full-sha>`); issue closed (`gh issue view <n> --json state`); Project status Done and next task (`node scripts/task/status.mjs --next`); local `main` synced (`git switch main && git pull --ff-only`, with approval for any local Git change the permissions require). Project status moves via built-in workflows; if it did not, report it and ask before changing any field.

Never merge, push, delete branches, close issues or edit the Project without approval covering that action.
