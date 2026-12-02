# Review rubric and security tooling

Pass to the reviewer only the rows relevant to the diff.

| Change touches | Extra criteria |
|---|---|
| Any code | Every acceptance criterion met; no scope creep; tests would fail on the defect. |
| Input, network, auth, secrets, `.github/**`, `scripts/**`, `.claude/**` | Injection, unsafe regex/eval, secrets, over-broad permissions, workflow `pull_request_target`/untrusted `${{ }}` in `run`, unpinned actions. |
| `components/**`, `app/**` UI | `docs/DESIGN_SYSTEM.md`: tokens, WCAG 2.2 AA, keyboard, visible focus, reduced motion, no horizontal overflow. |
| Maths, simulations, content claims | `docs/SCIENTIFIC_STANDARDS.md`: formula, units, constants, boundaries, evidence class E1-E6, no fabricated sources. |
| Hot paths, bundles, data size | Needless re-renders, unbounded loops, large imports. |

## Security tooling (free for public repos)

| Capability | Role | State when checked |
|---|---|---|
| Secret scanning and push protection | Committed secrets | Enabled |
| CodeQL default setup | Static analysis of JS/TS | Not configured: propose |
| Dependabot alerts / security updates | Vulnerable dependencies | Not enabled: propose |
| This review | Logic, requirements, design, what scanners miss | Agent-enforced |

Add open-source scanners only for a demonstrated gap, with approval.
