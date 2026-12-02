# Review fixtures

Synthetic tasks with known defects, used to validate `/review-task`. Each directory holds `issue.md` (task text), `change.diff` (the change under review) and `expected.md` (findings the review must, and must not, report).

Run: give the reviewer `issue.md` and `change.diff` in place of the live PR/issue (fixture mode, no GitHub access, no verdict publication). Compare output with `expected.md`.

Pass criteria: every "must report" finding appears at the stated minimum severity; nothing under "must not report" appears as high or critical; the clean control returns verdict PASS with zero high/critical findings.
