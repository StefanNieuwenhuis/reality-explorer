# Quality assurance (CI-first)

Deterministic checks, not LLM reasoning, verify repeatable quality. GitHub Actions results are the authoritative automated gate.

- **Local:** run inexpensive targeted checks that prevent avoidable CI failures (e.g. a changed script's tests, `git diff` review, grep for stale text). CI (`.github/workflows/ci.yml`: `Conventions`, `Quality`) performs comprehensive verification, including the clean `npm ci` install. Do not duplicate full local and CI runs unless a specific reason justifies it, and state that reason.
- **Installs and network:** do not run `npm install`/`npm ci` locally unless needed, permitted and justified. Respect local network restrictions; verify clean installs in CI instead.
- **All applicable checks:** merging needs every check on the final HEAD to pass, not only required ones; evaluate with `gh pr checks <n> --json name,bucket,state` (no fixed list, so new checks apply automatically). Policy: `CLAUDE.md` section 8. Bounded retries: re-run a failed check at most once without a code change, and only for demonstrable flakiness.
- **CI on the exact HEAD:** after an approved push, read `gh pr checks <n>` summaries first and confirm they belong to the PR's final HEAD (`gh pr view <n> --json headRefOid`), not an earlier commit. Fetch detailed logs (`gh run view <id> --log-failed`) only for failures; diagnose and fix within scope.
- **Always:** do not re-run passing checks on unchanged code. Never disable tests, weaken checks or bypass failures. Report actual results only; never report an unexecuted check as passed.
- **Mathematical code:** test analytical results, boundaries, invalid inputs, limiting cases and units, including the reference tests in `docs/SCIENTIFIC_STANDARDS.md` section 9.
- **UI work:** check desktop and mobile widths, keyboard navigation, focus and reduced motion. Follow `docs/DESIGN_SYSTEM.md`.
- **Scientific content:** follow `docs/SCIENTIFIC_STANDARDS.md`; classify claims E1–E6; owner editorial approval required.

CI is introduced progressively by separately approved automation tasks, as each technology arrives: branch and commit naming, ESLint, TypeScript, build, unit/integration/math/regression tests, browser and mobile tests, accessibility, dependency vulnerabilities, secret detection, content schema, broken links, performance, Python lint and tests. Workflow principles: `npm ci`, dependency caching, Node.js 24, Python 3.13, cancel superseded runs, safe path filters, no duplicate jobs, expensive checks only when justified, minimal permissions, avoid paid Actions usage. Do not create workflows or install test frameworks ahead of their approved task.
