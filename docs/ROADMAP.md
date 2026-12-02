# Reality Explorer — Development Roadmap

> **Historical migration baseline (ADR-013).** This file is frozen as
> of the AUT-06 migration on 2 December 2026 and is no longer updated.
> Task status and progress live in GitHub Issues and the private
> GitHub Project #6. Checkboxes below may be out of date.

## Planning baseline

- Duration: 12 weeks
- Estimated effort: 120 hours
- Weekly commitment: 10 hours
- Total tasks: 60
- Execution order: Sequential
- Current milestone: Week 2
- Current task: W02-T01

The sequence matters more than the calendar.
The schedule is an estimate, not a deadline.

## Phase 1 — Foundation

### Week 1 — Development environment

Objective: A functioning local website and Git repository.

- [x] W01-T01 — Verify development environment
- [x] W01-T02 — Create Next.js project
- [x] W01-T03 — Set up private GitHub repository
- [x] W01-T04 — Create project documentation and backlog
- [x] W01-T05 — Verify and commit project foundation

Definition of done:
The website runs locally, the repository is backed up,
and project documentation is available.

### Week 2 — Website foundation

Objective: A reusable, responsive website layout.

- [ ] W02-T01 — Define typography, colors and spacing
- [ ] W02-T02 — Create header, navigation and footer
- [ ] W02-T03 — Build homepage and five journey cards
- [ ] W02-T04 — Create Discover, Lab, Atlas and About routes
- [ ] W02-T05 — Test desktop and mobile layouts

Definition of done:
All navigation links work and the website has a
consistent visual identity.

### Week 3 — Discovery journey framework

Objective: A reusable, content-driven article system.

- [ ] W03-T01 — Define TypeScript journey schema
- [ ] W03-T02 — Create dynamic journey route
- [ ] W03-T03 — Build chapter and equation components
- [ ] W03-T04 — Build citation and scientific-status components
- [ ] W03-T05 — Render Journey 01 from JSON

Definition of done:
A new journey can be added through a valid content
file without changing the page template.

## Phase 2 — Scientific discovery journeys

### Week 4 — Mathematics and reality

Objective: Complete the first discovery journey.

- [ ] W04-T01 — Collect and verify scientific sources
- [ ] W04-T02 — Write the mathematics journey
- [ ] W04-T03 — Implement inverse-square law simulation
- [ ] W04-T04 — Test calculations and edge cases
- [ ] W04-T05 — Review claims and connect concepts

Definition of done:
Journey 01 is source-backed and includes a working
interactive experiment.

### Week 5 — The nature of time

Objective: Explore relativity and entropy.

- [ ] W05-T01 — Research special relativity and entropy
- [ ] W05-T02 — Create structured journey content
- [ ] W05-T03 — Implement time-dilation simulator
- [ ] W05-T04 — Test zero and relativistic speeds
- [ ] W05-T05 — Review claims and concept connections

Definition of done:
The journey renders correctly and the simulator
reproduces known relativistic results.

### Week 6 — Black holes

Objective: Explain black holes and the limits of physics.

- [ ] W06-T01 — Research observational and theoretical physics
- [ ] W06-T02 — Write the black hole journey
- [ ] W06-T03 — Implement Schwarzschild calculator
- [ ] W06-T04 — Test radius and Hawking temperature
- [ ] W06-T05 — Distinguish evidence and predictions

Definition of done:
The journey is complete and all modeled properties
have explicit assumptions.

### Week 7 — The mathematical universe

Objective: Explore emergence and mathematical reality.

- [ ] W07-T01 — Research mathematical realism and computation
- [ ] W07-T02 — Create journey content
- [ ] W07-T03 — Implement elementary cellular automata
- [ ] W07-T04 — Test Rules 30, 90, 110 and 184
- [ ] W07-T05 — Distinguish mathematics from physical hypotheses

Definition of done:
Visitors can manipulate cellular automata and
understand the limitations of the experiment.

### Week 8 — The nature of existence

Objective: Explore cosmology and metaphysics.

- [ ] W08-T01 — Research cosmological and philosophical sources
- [ ] W08-T02 — Write the existence journey
- [ ] W08-T03 — Implement nothingness thought experiment
- [ ] W08-T04 — Present competing perspectives fairly
- [ ] W08-T05 — Review and cross-link all five journeys

Definition of done:
All five journeys are available and the thought
experiment is distinguished from physical simulation.

## Phase 3 — Knowledge and intelligence

### Week 9 — Knowledge graph

Objective: Connect the discovery journeys.

- [ ] W09-T01 — Define concept and relationship schemas
- [ ] W09-T02 — Create at least 30 concept nodes
- [ ] W09-T03 — Add source-backed relationships
- [ ] W09-T04 — Implement Cytoscape graph explorer
- [ ] W09-T05 — Link concepts to journey chapters

Definition of done:
Visitors can explore concepts, inspect relationships
and navigate to connected journeys.

### Week 10 — Research agent

Objective: Automatically discover scientific research.

- [ ] W10-T01 — Create Python virtual environment
- [ ] W10-T02 — Connect arXiv and OpenAlex
- [ ] W10-T03 — Implement research relevance ranking
- [ ] W10-T04 — Generate structured AI research summaries
- [ ] W10-T05 — Add caching and spending controls

Definition of done:
A research query returns structured results with
real source identifiers and metadata.

### Week 11 — Verification and orchestration

Objective: Create a controlled editorial workflow.

- [ ] W11-T01 — Define research output schema
- [ ] W11-T02 — Implement claim-to-source verification
- [ ] W11-T03 — Generate proposed graph connections
- [ ] W11-T04 — Implement editorial approval workflow
- [ ] W11-T05 — Test complete research pipeline

Definition of done:
The workflow generates reviewable drafts with
sources and uncertainty labels without publishing
automatically.

## Phase 4 — Release

### Week 12 — Testing and launch

Objective: Release Reality Explorer version 1.0.

- [ ] W12-T01 — Run mathematical and software tests
- [ ] W12-T02 — Review scientific content and source links
- [ ] W12-T03 — Check accessibility, mobile and performance
- [ ] W12-T04 — Deploy website and configure domain
- [ ] W12-T05 — Publish announcement and document release

Definition of done:
The website is publicly accessible, all release
criteria are met, and known limitations are documented.

## Progress management

- Work on one task at a time.
- Mark tasks complete only after verification.
- Record completed work in SESSION_LOG.md.
- Record new ideas in BACKLOG.md.
- Record architectural decisions in DECISIONS.md.
- Keep the ChatGPT Project Command Center synchronized.
- Do not expand version 1.0 scope during development.
- Move unfinished work forward without increasing
  the required weekly commitment.
