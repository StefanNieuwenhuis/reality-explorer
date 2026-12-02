#!/usr/bin/env node
// Reality Explorer — compact, read-only progress and next-task report.
//
//   node scripts/task/status.mjs                 progress + next eligible task per track
//   node scripts/task/status.mjs --next          next executable task overall + next Product task
//   node scripts/task/status.mjs --next product|automation   that track's next task only
//
// Source of truth: GitHub Project #6 (ADR-013). One read-only call:
// `gh project item-list`. Never writes. Backlog items are never eligible.
// Eligibility is sequential: a track's next task is its lowest-Order item that
// is not Done. The Project has no dependency fields, so "outstanding
// prerequisites" means every lower-Order item in the same track must be Done,
// which holds by construction; any Status other than Todo/In Progress/Done
// or any duplicate/missing Order is reported as a problem and blocks selection.

import { execFileSync } from "node:child_process";
import { pathToFileURL } from "node:url";

const OWNER = "StefanNieuwenhuis";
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

function fetchItems() {
  const json = execFileSync("gh", ["project", "item-list", PROJECT, "--owner", OWNER, "--limit", "500", "--format", "json"], { encoding: "utf8", maxBuffer: 32 * 1024 * 1024 });
  // Project #6 may briefly hold items from the private archive repo; ignore them.
  return JSON.parse(json).items.filter((i) => i.repository === REPO_URL);
}

function main(argv) {
  const args = argv.slice(2);
  const nextOnly = args[0] === "--next";
  const rest = nextOnly ? args.slice(1) : args;
  const track = { automation: "Automation", product: "Product", undefined: "overall" }[rest[0]];
  if (!track || (nextOnly && rest.length > 1) || (!nextOnly && rest.length)) {
    console.error("usage: status.mjs [--next [product|automation]]");
    process.exit(2);
  }
  console.log(render(analyze(fetchItems()), { nextOnly, track }));
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) main(process.argv);
