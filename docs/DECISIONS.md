# Reality Explorer — Architectural Decision Records

## Purpose

Record important technical and strategic decisions,
their rationale and the conditions under which they
should be reconsidered.

Do not reopen accepted decisions without new evidence
or a concrete technical requirement.

## ADR-001 — Hobby-first development

Status: Accepted

Decision:
Start with a small, free scientific discovery website.
Defer monetization and commercial infrastructure.

Rationale:
Minimize financial risk and operational complexity
while preserving long-term growth potential.

Revisit when:
The website attracts a recurring audience and
demonstrates demand for premium features.

## ADR-002 — Frontend architecture

Status: Accepted

Decision:
Use Next.js, TypeScript, React and Tailwind CSS.

Rationale:
Provide a maintainable, extensible foundation for
interactive scientific content and visualizations.

Installed baseline:
- Next.js 16.4.6
- React 19.3.0
- TypeScript 5.x
- Tailwind CSS 4.3.3
- ESLint 9.x

Revisit when:
A concrete technical limitation prevents implementation
of an approved feature.

## ADR-003 — Development runtime

Status: Accepted

Decision:
Use Node.js 24 LTS and Python 3.13.

Verified environment:
- macOS ARM64
- Node.js 24.23.0
- Python 3.13.18
- Git 2.50.1
- VS Code 1.148.0
- Homebrew 7.0.18

Use python3.13 explicitly when creating Python
virtual environments.

Rationale:
Maintain supported, predictable development runtimes.

Revisit when:
Security updates, support lifecycles or dependency
requirements justify a version change.

## ADR-004 — Content storage

Status: Accepted

Decision:
Store initial scientific content in structured JSON
files within the Git repository.

Defer PostgreSQL and external databases.

Rationale:
Five initial discovery journeys do not require
dedicated database infrastructure.

Revisit when:
User accounts, dynamic content or data volume
require persistent database storage.

## ADR-005 — Scientific simulations

Status: Accepted

Decision:
Use deterministic TypeScript calculations, SVG
and Canvas for initial interactive experiments.

Use KaTeX for mathematical notation.

Rationale:
Scientific calculations must be reproducible,
testable and independent of AI-generated responses.

Revisit when:
Advanced numerical models require additional
scientific computing libraries.

## ADR-006 — Knowledge graph

Status: Accepted

Decision:
Use Cytoscape.js with structured concept and
relationship data.

Rationale:
Enable interactive knowledge exploration without
requiring a dedicated graph database.

Revisit when:
Graph size or query complexity exceeds the
capabilities of the initial implementation.

## ADR-007 — Agentic AI architecture

Status: Accepted

Decision:
Start with a simple Python research workflow.

Workflow:
Discover -> Research -> Verify -> Draft -> Human review

Use arXiv and OpenAlex as initial research sources,
subject to their access and reuse conditions.

Defer complex multi-agent orchestration frameworks.

Rationale:
Prioritize scientific reliability, transparency
and maintainability over architectural complexity.

Revisit when:
The research workflow demonstrates a concrete
need for more advanced orchestration.

## ADR-008 — Version control

Status: Accepted

Decision:
Use Git with a private personal GitHub repository.

Repository:
https://github.com/StefanNieuwenhuis/reality-explorer

Primary branch:
main

Use a repository-specific personal Git identity.

Rationale:
Maintain version history, recoverability and
separation from professional repositories.

Revisit when:
Collaboration requires additional branching
or access-control policies.

## ADR-009 — Scientific publication

Status: Accepted

Decision:
Require human editorial approval before publishing
AI-generated scientific content.

Every important claim must have an appropriate
source and clearly communicate uncertainty.

Rationale:
Scientific credibility is a core product feature.

Revisit when:
A validated quality-control process supports
limited, controlled publication automation.

## ADR-010 — Hosting

Status: Proposed

Decision:
Use Vercel as the initial hosting candidate.

Rationale:
Straightforward deployment of Next.js applications
with minimal infrastructure management.

Revisit when:
Hosting costs, commercial usage terms or technical
requirements are evaluated before deployment.

## ADR-011 — Testing

Status: Accepted

Decision:
Use Vitest for unit and mathematical tests.
Use Playwright for browser and integration tests.

Install these tools when their corresponding
development tasks require them.

Rationale:
Ensure reproducible scientific calculations
and reliable website functionality.

## ADR-012 — Project management

Status: Accepted; project-management portion superseded by ADR-013

Decision:
Follow the 12-week roadmap with 60 identified tasks.

Maintain the ChatGPT Project Command Center as the
primary project overview and repository documentation
as the version-controlled technical reference.

Work on one active task at a time.

Rationale:
Provide predictable execution, clear dependencies
and objective completion criteria.

## ADR-013 — GitHub Issues and Projects as task source of truth

Date: 2 December 2026

Status: Accepted

Context:
Task progress was tracked in docs/ROADMAP.md, docs/BACKLOG.md
and the ChatGPT Project Command Center. The repository
documents fell behind confirmed progress, and manual
synchronization proved error-prone.

Decision:
GitHub Issues and the private GitHub Project #6
("Reality Explorer", linked to this repository) are
authoritative for tasks, roadmap progress and backlog.
This supersedes the project-management portion of ADR-012.
The 12-week plan, 60 product tasks and one active task at a
time remain in force.

- Each task is one issue with a stable hidden identifier
  (`<!-- re-id: W02-T04 -->`); titles may change.
- Three separate tracks: Product (60 tasks, 12 weekly
  milestones), Automation (AUT-XX) and Backlog (BL-XXX,
  outside v1.0 scope). Only Product counts toward progress.
- docs/ROADMAP.md and docs/BACKLOG.md are frozen as historical
  migration baselines.
- docs/SESSION_LOG.md and docs/DECISIONS.md remain in the
  repository and remain authoritative for session history and
  architecture decisions.
- The ChatGPT Project Command Center remains the human-facing
  overview and is synchronized separately.

Rationale:
A single, queryable source of truth with native automation
and progress charts, version-linked to commits and pull
requests, without duplicate manual bookkeeping.

Alternatives considered:
Keep Markdown tracking (rejected: drifts from reality);
draft project items instead of issues (rejected: no stable
URLs, labels or milestones).

Consequences:
- The migration is reproducible with
  scripts/github/migrate.mjs; it runs only on explicit approval.
- Timeline dates are deferred; milestones carry no deadlines.
- Task-specific acceptance criteria live in issue bodies.

Revisit when:
GitHub Projects no longer meets the needs of the project
or the project moves to a different platform.

## Template for future decisions

### ADR-XXX — Decision title

Date:

Status: Proposed / Accepted / Superseded

Context:

Decision:

Rationale:

Alternatives considered:

Consequences:

Revisit when:
