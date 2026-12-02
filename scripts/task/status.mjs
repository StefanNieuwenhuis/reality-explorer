#!/usr/bin/env node
// Reality Explorer — compact, read-only progress and next-task report.
//
//   node scripts/task/status.mjs                 progress + next eligible task per track
//   node scripts/task/status.mjs --next          next executable task overall + next Product task
//   node scripts/task/status.mjs --next product|automation   that track's next task only
//   node scripts/task/status.mjs --eligible [--json]   REST-only remote selection (AUT-12)
//
// Source of truth: GitHub Project #6 (ADR-013). One read-only call:
// `gh project item-list`. Never writes. `--eligible` uses only REST GETs
// (cloud sessions cannot use GraphQL) and also never writes. Backlog items are never eligible.
// Eligibility is sequential: a track's next task is its lowest-Order item that
// is not Done. The Project has no dependency fields, so "outstanding
// prerequisites" means every lower-Order item in the same track must be Done,
// which holds by construction; any Status other than Todo/In Progress/Done
// or any duplicate/missing Order is reported as a problem and blocks selection.

import { execFileSync } from "node:child_process";
import { pathToFileURL } from "node:url";

export const OWNER = "StefanNieuwenhuis";
const PROJECT = "6";
const REPO_URL = "https://github.com/StefanNieuwenhuis/reality-explorer";
const TRACKS = ["Product", "Automation"];
const STATUSES = new Set(["Todo", "In Progress", "Done"]);

export function analyze(items) {
  const out = { tracks: {}, problems: [], milestones: [], backlog: 0 };
  out.backlog = items.filter((i) => i.track === "Backlog").length;
  for (const track of TRACKS) {
    const list = items.filter((i) => i.track === track).sort((a, b) => a.order - b.order);
    const done = list.filter((i) => i.status === "Done").length;
    const active = list.filter((i) => i.status === "In Progress");
    const problems = [];
    for (const i of list) {
      if (!STATUSES.has(i.status)) problems.push(`${i["task ID"]}: unexpected status "${i.status ?? ""}"`);
      if (!Number.isFinite(i.order)) problems.push(`${i["task ID"]}: missing Order`);
    }
    const orders = list.map((i) => i.order);
    for (const o of orders.filter((o, k) => orders.indexOf(o) !== k)) problems.push(`${track}: duplicate Order ${o}`);
    const first = list.find((i) => i.status !== "Done");
    if (active.length > 1) problems.push(`${track}: ${active.length} tasks In Progress`);
    // Another track's active task also conflicts with "one active task at a time".
    const next = problems.length ? null : first ?? null;
    out.tracks[track] = { total: list.length, done, active: active.map((i) => i["task ID"]), next, problems };
    out.problems.push(...problems);
  }
  const ms = new Map();
  for (const i of items.filter((x) => x.track === "Product")) {
    const t = i.milestone?.title ?? "(none)";
    const m = ms.get(t) ?? { title: t, done: 0, total: 0 };
    m.total += 1;
    if (i.status === "Done") m.done += 1;
    ms.set(t, m);
  }
  out.milestones = [...ms.values()];
  const anyActive = TRACKS.flatMap((t) => out.tracks[t].active);
  if (anyActive.length > 1) out.problems.push(`multiple active tasks: ${anyActive.join(", ")}`);
  // Next executable overall: the active task if any, else the next Automation task
  // (automation prerequisites precede product work by convention; the Project has no
  // dependency fields, so this is unverified), else the next Product task.
  // Blocked by any problem. Backlog is never eligible.
  const pick = (id) => TRACKS.map((t) => out.tracks[t].next).find((n) => n && n["task ID"] === id);
  out.executable = out.problems.length ? null : (anyActive.length ? pick(anyActive[0]) : out.tracks.Automation.next ?? out.tracks.Product.next) ?? null;
  return out;
}

const label = (i) => (i ? `${i["task ID"]} — ${i.title.replace(/^[A-Za-z0-9-]+ — /, "")} [${i.status}${i.milestone ? `; ${i.milestone.title}` : ""}]` : "none (track complete)");

export function render(a, { nextOnly, track }) {
  const lines = [];
  if (nextOnly && track === "overall") {
    lines.push(`executable: ${a.executable ? label(a.executable) : a.problems.length ? "blocked" : "none"}`);
    lines.push(`next Product: ${label(a.tracks.Product.next)}`);
  } else if (nextOnly) {
    const t = a.tracks[track];
    lines.push(`next ${track}: ${t.next ? label(t.next) : t.problems.length ? "blocked" : "none (track complete)"}`);
    if (t.active.length) lines.push(`active: ${t.active.join(", ")}`);
  } else {
    for (const tr of TRACKS) {
      const t = a.tracks[tr];
      lines.push(`${tr}: ${t.done}/${t.total} done${t.active.length ? `; active ${t.active.join(", ")}` : ""}`);
      lines.push(`  next: ${t.next ? label(t.next) : t.problems.length ? "blocked" : "none (track complete)"}`);
    }
    lines.push(`executable: ${a.executable ? label(a.executable) : a.problems.length ? "blocked" : "none"}`);
    lines.push("Product by milestone:");
    for (const m of a.milestones) lines.push(`  ${m.done}/${m.total} ${m.title}`);
    lines.push(`Backlog: ${a.backlog} (never auto-selected)`);
  }
  if (a.problems.length) lines.push(`PROBLEMS: ${a.problems.join("; ")}`);
  return lines.join("\n");
}

// ---- Remote autonomous selection (AUT-12). Pure functions + REST fetch. ----
// Fail closed: anything ambiguous (duplicate task IDs, unknown dependency,
// label not applied by the maintainer) excludes the task or all selection.
export const MAX_PER_RUN = 2;
export const MAX_OUTSTANDING = 5;
export const LABELS = { ready: "status:ready", blocked: "status:blocked", claimed: "agent:claimed" };
export const REPO = `repos/${OWNER}/reality-explorer`;

// Task ID from an issue title. Two formats exist: "[AUT-07a] Name" and "W03-T01 — Name"
// (em dash, the format of nearly all issues). Anything else yields null (never guessed).
export const taskIdOf = (title) => {
  const t = String(title ?? "");
  return /^\[([A-Z0-9]+-[A-Za-z0-9]+)\] \S/.exec(t)?.[1] ?? /^([A-Z0-9]+-[A-Za-z0-9]+) — \S/.exec(t)?.[1] ?? null;
};
export const claimBranch = (id) => `claude/${id.toLowerCase()}`;
const branchHasId = (name, id) => new RegExp(`(^|[/-])${id.toLowerCase()}($|[/-])`).test(name);

// Explicit dependency declaration in the issue body: "Depends on: A, B" or "Depends on: none".
// Returns null when absent (not explicit, so not eligible).
export function parseDependencies(body) {
  const m = /^[ \t>*-]*Depends on:[ \t]*(.+)$/im.exec(body ?? "");
  if (!m) return null;
  const v = m[1].trim().replace(/[.`*]/g, "");
  if (/^none$/i.test(v)) return [];
  const ids = v.split(/[\s,;]+/).filter(Boolean);
  return ids.every((x) => /^[A-Z0-9]+-[A-Za-z0-9]+$/.test(x)) && ids.length ? ids : null;
}

// Actor of the latest effective `labeled` event for a label (null when removed or never applied).
export function latestLabelActor(events, label) {
  let actor = null;
  for (const e of events) {
    if (e.label?.name !== label) continue;
    if (e.event === "labeled") actor = e.actor?.login ?? null;
    if (e.event === "unlabeled") actor = null;
  }
  return actor;
}

function indexTasks(issues) {
  const problems = [];
  const byId = new Map();
  const byNum = new Map();
  for (const i of issues.filter((x) => !x.pull_request)) {
    const id = taskIdOf(i.title);
    if (!id) continue;
    const t = { number: i.number, id, open: i.state === "open", reason: i.state_reason ?? null, labels: new Set((i.labels ?? []).map((l) => l.name ?? l)), body: i.body ?? "" };
    if (byId.has(id)) problems.push(`duplicate task ID ${id}`);
    byId.set(id, t);
    byNum.set(t.number, t);
  }
  return { byId, byNum, problems, open: [...byNum.values()].filter((t) => t.open) };
}

// Claims, open PRs and limits. One unique task counts once however many of
// {label, claim branch, PR} it has; claude/ PRs that map to no task count each.
function claimState({ open, byNum }, names, pulls) {
  const prTask = (pr) => {
    const c = /\b(?:close[sd]?|fix(?:e[sd])?|resolve[sd]?)\s+#(\d+)/i.exec(pr.body ?? "");
    if (c && byNum.has(+c[1])) return byNum.get(+c[1]);
    return open.find((t) => branchHasId(pr.head.ref, t.id)) ?? null;
  };
  const withPr = new Map();
  for (const pr of pulls) { const t = prTask(pr); if (t) withPr.set(t.number, pr.number); }
  const claims = new Set(open.filter((t) => t.labels.has(LABELS.claimed) || names.has(claimBranch(t.id))).map((t) => t.number));
  const outstanding = new Set(claims);
  for (const pr of pulls.filter((p) => p.head.ref.startsWith("claude/"))) outstanding.add(prTask(pr)?.number ?? `pr:${pr.number}`);
  const active = [...claims].filter((n) => !withPr.has(n)); // claimed, no PR yet: possibly interrupted, never taken over
  const slots = active.length ? 0 : Math.max(0, Math.min(MAX_PER_RUN, MAX_OUTSTANDING - outstanding.size));
  return { withPr, outstanding, active, slots };
}

function unsatisfied(deps, byId) {
  return deps.filter((d) => { const x = byId.get(d); return !x || x.open || x.reason === "not_planned"; });
}

// First reason a ready task is not eligible, or null.
function rejection(t, ctx) {
  const { names, readyBy, maintainer, withPr, byId } = ctx;
  const hit = [...names].find((n) => branchHasId(n, t.id));
  const deps = parseDependencies(t.body);
  const bad = deps ? unsatisfied(deps, byId) : [];
  const checks = [
    [t.labels.has("track:backlog") || t.labels.has("scope:post-v1"), "backlog / post-v1"],
    [t.labels.has(LABELS.blocked), "status:blocked"],
    [t.labels.has(LABELS.claimed), "agent:claimed"],
    [readyBy[t.number] !== maintainer, "status:ready not applied by maintainer"],
    [hit, `branch exists: ${hit}`],
    [withPr.has(t.number), `open PR #${withPr.get(t.number)}`],
    [deps === null, "no explicit 'Depends on:' declaration"],
    [bad.length, `unsatisfied dependencies: ${bad.join(", ")}`],
  ];
  return checks.find(([failed]) => failed)?.[1] ?? null;
}

export function selectEligible({ issues, branches, pulls, readyBy = {}, maintainer = OWNER }) {
  const idx = indexTasks(issues);
  const names = new Set(branches.map((b) => b.name));
  const cs = claimState(idx, names, pulls);
  const ctx = { names, readyBy, maintainer, withPr: cs.withPr, byId: idx.byId };
  const skipped = [];
  const cands = [];
  // A ready issue whose title carries no recognisable task ID must be visible, never silently dropped.
  for (const i of issues.filter((x) => !x.pull_request && x.state === "open" && !taskIdOf(x.title) && (x.labels ?? []).some((l) => (l.name ?? l) === LABELS.ready))) {
    skipped.push(`#${i.number}: ${LABELS.ready} but no recognisable task ID in title`);
  }
  for (const t of idx.open.filter((x) => x.labels.has(LABELS.ready)).sort((a, b) => a.number - b.number)) {
    const why = rejection(t, ctx);
    if (why) skipped.push(`${t.id} (#${t.number}): ${why}`);
    else cands.push(t);
  }
  const eligible = idx.problems.length ? [] : cands.slice(0, cs.slots).map((t) => ({ id: t.id, number: t.number, branch: claimBranch(t.id) }));
  return { eligible, skipped, slots: cs.slots, outstanding: cs.outstanding.size, active: cs.active, problems: idx.problems };
}

function renderEligible(r) {
  const lines = [`slots: ${r.slots} (outstanding ${r.outstanding}/${MAX_OUTSTANDING}, max ${MAX_PER_RUN} per run, active unfinished claims ${r.active.length})`];
  lines.push(`eligible: ${r.eligible.length ? r.eligible.map((e) => `${e.id} (#${e.number}) -> ${e.branch}`).join("; ") : "none"}`);
  for (const s of r.skipped) lines.push(`skipped: ${s}`);
  if (r.problems.length) lines.push(`PROBLEMS: ${r.problems.join("; ")}`);
  return lines.join("\n");
}

export const api = (path) => JSON.parse(execFileSync("gh", ["api", path], { encoding: "utf8", maxBuffer: 32 * 1024 * 1024 }));
export function apiPages(path) {
  const sep = path.includes("?") ? "&" : "?";
  const all = [];
  for (let p = 1; p <= 20; p++) {
    const r = api(`${path}${sep}per_page=100&page=${p}`);
    all.push(...r);
    if (r.length < 100) return all;
  }
  throw new Error(`too many pages: ${path}`); // fail closed
}

function fetchEligible() {
  const issues = apiPages(`${REPO}/issues?state=all`);
  const branches = apiPages(`${REPO}/branches`);
  const pulls = apiPages(`${REPO}/pulls?state=open`);
  const readyBy = {};
  for (const i of issues.filter((x) => !x.pull_request && x.state === "open" && x.labels.some((l) => l.name === LABELS.ready))) {
    readyBy[i.number] = latestLabelActor(apiPages(`${REPO}/issues/${i.number}/events`), LABELS.ready);
  }
  return { issues, branches, pulls, readyBy };
}

function fetchItems() {
  const json = execFileSync("gh", ["project", "item-list", PROJECT, "--owner", OWNER, "--limit", "500", "--format", "json"], { encoding: "utf8", maxBuffer: 32 * 1024 * 1024 });
  // Project #6 may briefly hold items from the private archive repo; ignore them.
  return JSON.parse(json).items.filter((i) => i.repository === REPO_URL);
}

function main(argv) {
  const args = argv.slice(2);
  if (args[0] === "--eligible") {
    if (args.length > 2 || (args[1] && args[1] !== "--json")) { console.error("usage: status.mjs --eligible [--json]"); process.exit(2); }
    const r = selectEligible(fetchEligible());
    console.log(args[1] ? JSON.stringify(r) : renderEligible(r));
    return;
  }
  const nextOnly = args[0] === "--next";
  const rest = nextOnly ? args.slice(1) : args;
  const track = { automation: "Automation", product: "Product", undefined: "overall" }[rest[0]];
  if (!track || (nextOnly && rest.length > 1) || (!nextOnly && rest.length)) {
    console.error("usage: status.mjs [--next [product|automation] | --eligible [--json]]");
    process.exit(2);
  }
  console.log(render(analyze(fetchItems()), { nextOnly, track }));
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) main(process.argv);
