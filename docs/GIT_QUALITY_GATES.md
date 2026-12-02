# Git quality gates (AUT-09)

Enforced by GitHub ruleset **Protect main** (ID `28555794`, active,
target `refs/heads/main`). Public repository; rulesets need no paid plan.

## Enforced controls (ruleset)

| Control | Setting |
|---|---|
| Pull request required | Yes; 0 required approvals (single owner) |
| Required checks | `Conventions`, `Quality` (GitHub Actions app, integration 15368); branch must be up to date (strict) |
| Direct push | Blocked by the pull-request rule |
| Force push | Blocked (`non_fast_forward`) |
| Deletion of `main` | Blocked (`deletion`) |
| Bypass | No bypass actors; `current_user_can_bypass: never` |
| Merge methods | merge, squash and rebase allowed; merge commits preserved |

Autonomous integration stays possible: no human reviewer is mandatory, and
agents can open PRs and report checks. There is no mandatory AI review; native
`/code-review` and `/security-review` run on demand only.

## Behavioural controls (not enforced by GitHub)

Rules in `CLAUDE.md`: owner approval for commit, push, merge and
acceptance; one task per branch; no dependency changes without approval;
Conventional Commits and Branches. Violating these is not blocked by the
ruleset.

## Verification evidence

- Ruleset configuration read via `gh api repos/StefanNieuwenhuis/reality-explorer/rulesets/28555794`.
- Merge eligibility while checks pending and after pass: observed on the AUT-09 PR (record in the PR).

## Untested negative scenarios

By decision, no throwaway PR, deliberately failing CI or direct push to
`main` was attempted. Not directly exercised: failing-check merge block,
missing-check merge block, direct-push rejection, force-push rejection,
deletion rejection. They rely on documented GitHub ruleset behaviour.

## Platform limitations

- Check names are matched by name and app; a renamed job would block merging until the ruleset is updated.
- Zero required approvals means the PR rule gates the path, not review quality. Quality rests on deterministic CI and owner acceptance.
