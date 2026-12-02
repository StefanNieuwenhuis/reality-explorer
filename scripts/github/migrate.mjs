#!/usr/bin/env node
// Reality Explorer — GitHub Issues and Projects migration (AUT-06, reused by AUT-09
// to publish the issue set into the new public repository).
//
// Usage:
//   node scripts/github/migrate.mjs manifest --source=<owner/repo>   Snapshot the live private archive into manifest.json (read-only).
//   node scripts/github/migrate.mjs plan       Read-only dry run: validate and diff against GitHub.
//   node scripts/github/migrate.mjs apply      Create missing remote resources (requires approval).
//
// Idempotent and resumable: every phase re-reads remote state and only
// creates what is missing. Issues and milestones are matched by a stable
// `<!-- re-id: ... -->` marker, never by title. Existing titles and bodies
// are never overwritten, issues are never reopened, nothing is deleted.
// Requires only Node.js 24 and an authenticated GitHub CLI (`gh`).
//
// Live-project safety: `apply` requires `--confirm=<token>`, a hash of the exact
// operations shown by `plan`; any remote change in between invalidates it.
// The destination must be the PUBLIC repo with a PRIVATE `-archive` sibling,
// so the script refuses to run against the archive itself.

import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, "..", "..");
const MANIFEST_PATH = join(HERE, "manifest.json");
const REPO = "StefanNieuwenhuis/reality-explorer";
const OWNER = REPO.split("/")[0];
const PROJECT_TITLE = "Reality Explorer";
const MARKER = /<!-- re-id: ([A-Za-z0-9-]+) -->/;
const EXPECTED = { product: 60, productClosed: 8, automation: 15, automationClosed: 10, backlog: 52, weeks: 12 };


const marker = (id) => `<!-- re-id: ${id} -->`;
const sleep = (ms) => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);

// ---------------------------------------------------------------- manifest

// The manifest is a sanitized snapshot of the live private archive repo
// (GitHub is authoritative, ADR-013), never derived from frozen docs.
function buildManifest(source) {
  const r = readRemote(source);
  const p = r.project;
  if (!p) throw new Error(`no project titled "${PROJECT_TITLE}"`);
  const byUrl = new Map(p.items.map((it) => [it.content?.url, it]));
  const val = (it, f) => it.fieldValues.nodes.find((v) => v.field?.name === f);
  const issues = r.issues.map((i) => {
    const it = byUrl.get(i.url);
    // Issues created by hand (e.g. AUT-07a) have no marker; the Task ID field is authoritative.
    const id = i.body.match(MARKER)?.[1] ?? val(it ?? { fieldValues: { nodes: [] } }, "Task ID")?.text;
    if (!id || !it) throw new Error(`issue #${i.number} lacks task ID or project item`);
    const body = MARKER.test(i.body) ? i.body : `${marker(id)}\n\n${i.body}`;
    return {
      id, track: val(it, "Track").name, order: val(it, "Order").number, title: i.title,
      labels: i.labels.map((l) => l.name).sort(), milestone: i.milestone?.title ?? null,
      state: i.state === "CLOSED" ? "closed" : "open",
      closeComment: i.state === "CLOSED" ? "Completed. Closed in the private archive before publication; task ID preserved." : null,
      body,
    };
  }).sort((a, b) => a.track.localeCompare(b.track) || a.order - b.order);
  const milestones = r.milestones.map((x) => ({ id: x.description.match(MARKER)[1], title: x.title, description: x.description, state: x.state })).sort((a, b) => a.id.localeCompare(b.id));
  const labels = r.labels.map(({ name, color, description }) => ({ name, color, description })).sort((a, b) => a.name.localeCompare(b.name));
  const project = {
    title: PROJECT_TITLE, visibility: "PRIVATE",
    fields: p.fields.filter((f) => ["Track", "Task ID", "Order"].includes(f.name)).map((f) => ({ name: f.name, type: f.dataType, ...(f.options ? { options: f.options.map((o) => o.name) } : {}) })),
    views: p.views.map((v) => ({ name: v.name })),
  };
  return { source, labels, milestones, issues, project };
}

function validate(m) {
  const errors = [];
  const count = (track, state) => m.issues.filter((i) => i.track === track && (!state || i.state === state)).length;
  const check = (label, actual, expected) => actual !== expected && errors.push(`${label}: ${actual}, expected ${expected}`);
  check("product issues", count("Product"), EXPECTED.product);
  check("product closed", count("Product", "closed"), EXPECTED.productClosed);
  check("automation issues", count("Automation"), EXPECTED.automation);
  check("automation closed", count("Automation", "closed"), EXPECTED.automationClosed);
  check("backlog issues", count("Backlog"), EXPECTED.backlog);
  check("milestones", m.milestones.length, EXPECTED.weeks);
  const ids = m.issues.map((i) => i.id);
  const dup = ids.filter((id, i) => ids.indexOf(id) !== i);
  if (dup.length) errors.push(`duplicate manifest IDs: ${dup.join(", ")}`);
  for (const w of m.milestones) if (!/Objective: \S/.test(w.description) || !/Definition of done: \S/.test(w.description)) errors.push(`${w.id}: missing objective or definition of done`);
  const idShape = { Product: /^W\d{2}-T0[1-5]$/, Automation: /^AUT-\d{2}a?$/, Backlog: /^BL-\d{3}$/ };
  for (const [track, re] of Object.entries(idShape)) {
    const list = m.issues.filter((i) => i.track === track);
    if (list.some((i) => !re.test(i.id))) errors.push(`${track} ID malformed`);
    if (list.some((i, k) => k > 0 && !(i.order > list[k - 1].order))) errors.push(`${track} Order not strictly increasing`);
  }
  for (const i of m.issues) {
    if (!i.title || !(i.title.startsWith(`${i.id} — `) || i.title.startsWith(`[${i.id}] `)) || i.title.length <= i.id.length + 3) errors.push(`${i.id}: title missing or malformed`);
    if (!i.body.startsWith(marker(i.id))) errors.push(`${i.id}: body marker missing`);
    if (i.state === "closed" && !i.closeComment) errors.push(`${i.id}: closed without evidence comment`);
  }
  // Everything below becomes public: fail closed on confidential or personal strings.
  const SENSITIVE = /[\w.+-]+@[\w-]+\.[a-z]{2,}|\/Users\/|_authToken|gh[pousr]_\w{20,}|github_pat_/i;
  for (const x of [...m.issues.flatMap((i) => [i.title, i.body, i.closeComment]), ...m.milestones.map((x) => x.description), ...m.labels.map((l) => l.description)]) {
    if (x && SENSITIVE.test(x)) errors.push("publication audit: sensitive pattern in manifest text");
  }
  const blockers = [];
  return { errors, blockers };
}

// ---------------------------------------------------------------- remote

// Every mutating call goes through ghWrite, which fails closed unless the
// `apply` command has explicitly enabled writes after all checks passed.
let WRITES_ENABLED = false;
function exec(args, input) {
  return execFileSync("gh", args, { encoding: "utf8", input, stdio: ["pipe", "pipe", "pipe"], maxBuffer: 64 * 1024 * 1024 });
}
function gh(args) {
  const mutating = (args[0] === "api" && args.some((a) => /^(-X|--method)$/.test(a) || /^(title|state|description)=/.test(a)) && args[1] !== "graphql")
    || (args[0] === "api" && args[1] === "graphql" && args.some((a) => /^query=\s*mutation/.test(a)));
  if (mutating) throw new Error(`refused: mutating call through read path: gh ${args.slice(0, 3).join(" ")}`);
  return exec(args);
}
function ghWrite(args, input) {
  if (!WRITES_ENABLED) throw new Error(`refused: write attempted outside apply: gh ${args.slice(0, 3).join(" ")}`);
  return exec(args, input);
}
const ghJson = (args) => JSON.parse(gh(args) || "null");
const graphqlArgs = (query, vars) => {
  const args = ["api", "graphql", "-f", `query=${query}`];
  for (const [k, v] of Object.entries(vars)) args.push(typeof v === "number" ? "-F" : "-f", `${k}=${v}`);
  return args;
};
const graphql = (query, vars = {}) => JSON.parse(gh(graphqlArgs(query, vars))).data;
const graphqlWrite = (query, vars = {}) => JSON.parse(ghWrite(graphqlArgs(query, vars))).data;

function verifyDestination() {
  const r = ghJson(["repo", "view", REPO, "--json", "nameWithOwner,visibility,isInOrganization,owner,hasIssuesEnabled,hasProjectsEnabled"]);
  const origin = execFileSync("git", ["remote", "get-url", "origin"], { cwd: ROOT, encoding: "utf8" }).trim();
  const viewer = gh(["api", "user", "--jq", ".login"]).trim();
  const problems = [];
  if (r.nameWithOwner !== REPO) problems.push(`repo is ${r.nameWithOwner}`);
  if (r.visibility !== "PUBLIC") problems.push(`visibility is ${r.visibility}; the destination must be the public repo`);
  const arch = ghJson(["repo", "view", `${REPO}-archive`, "--json", "visibility"]);
  if (arch.visibility !== "PRIVATE") problems.push("archive repo is not private");
  if (r.isInOrganization) problems.push("repo belongs to an organization");
  if (!r.hasIssuesEnabled || !r.hasProjectsEnabled) problems.push("issues or projects disabled");
  if (origin.replace(/\.git$/, "") !== `https://github.com/${REPO}`) problems.push(`origin is ${origin}`);
  if (viewer !== OWNER) problems.push(`authenticated as ${viewer}`);
  if (problems.length) throw new Error(`destination check failed: ${problems.join("; ")}`);
  return `${REPO} ${r.visibility} personal account, gh user ${viewer}`;
}

const PROJECT_QUERY = `query($login:String!,$number:Int!,$after:String){user(login:$login){projectV2(number:$number){
  id public repositories(first:20){nodes{nameWithOwner}} views(first:50){nodes{id name}}
  fields(first:50){nodes{... on ProjectV2FieldCommon{id name dataType} ... on ProjectV2SingleSelectField{options{id name}}}}
  items(first:100,after:$after){pageInfo{hasNextPage endCursor} nodes{id content{... on Issue{url}}
    fieldValues(first:20){nodes{
      ... on ProjectV2ItemFieldTextValue{text field{... on ProjectV2FieldCommon{name}}}
      ... on ProjectV2ItemFieldNumberValue{number field{... on ProjectV2FieldCommon{name}}}
      ... on ProjectV2ItemFieldSingleSelectValue{name field{... on ProjectV2FieldCommon{name}}}}}}}}}}`;

function readRemote(repo = REPO) {
  const labels = ghJson(["label", "list", "-R", repo, "--limit", "500", "--json", "name,color,description"]);
  const milestones = JSON.parse(gh(["api", "--paginate", "--slurp", `repos/${repo}/milestones?state=all&per_page=100`])).flat();
  const issues = ghJson(["issue", "list", "-R", repo, "--state", "all", "--limit", "2000", "--json", "number,title,body,state,labels,milestone,url"]);
  const projects = ghJson(["project", "list", "--owner", OWNER, "--limit", "200", "--format", "json"]).projects.filter((p) => p.title === PROJECT_TITLE && !p.closed);
  let project = null;
  if (projects.length > 1) throw new Error(`duplicate projects titled "${PROJECT_TITLE}": ${projects.map((p) => p.number).join(", ")}`);
  if (projects.length === 1) {
    const number = projects[0].number;
    const items = [];
    let after = null;
    let p;
    do {
      p = graphql(PROJECT_QUERY, { login: OWNER, number, ...(after ? { after } : {}) }).user.projectV2;
      items.push(...p.items.nodes);
      after = p.items.pageInfo.hasNextPage ? p.items.pageInfo.endCursor : null;
    } while (after);
    project = { number, id: p.id, public: p.public, repos: p.repositories.nodes.map((n) => n.nameWithOwner), views: p.views.nodes, fields: p.fields.nodes.filter((f) => f.name), items };
  }
  return { labels, milestones, issues, project };
}

function indexByMarker(list, text) {
  const map = new Map();
  const dups = [];
  for (const x of list) {
    const id = (text(x) || "").match(MARKER)?.[1];
    if (!id) continue;
    if (map.has(id)) dups.push(id);
    map.set(id, x);
  }
  return { map, dups };
}

// ---------------------------------------------------------------- diff

function diff(m, remote) {
  const ops = [];
  const issuesBy = indexByMarker(remote.issues, (i) => i.body);
  const milestonesBy = indexByMarker(remote.milestones, (x) => x.description);
  const duplicates = [...issuesBy.dups.map((d) => `issue ${d}`), ...milestonesBy.dups.map((d) => `milestone ${d}`)];
  const ids = new Set(m.issues.map((i) => i.id));
  const collisions = remote.issues.filter((i) => !MARKER.test(i.body || "") && ids.has((i.title.match(/^([A-Z0-9]+-[A-Z0-9]+)/) || [])[1]));
  duplicates.push(...collisions.map((i) => `unmarked issue #${i.number} "${i.title}"`));
  const msTitles = new Set(m.milestones.map((x) => x.title));
  duplicates.push(...remote.milestones.filter((x) => !MARKER.test(x.description || "") && msTitles.has(x.title)).map((x) => `unmarked milestone "${x.title}"`));
  if (remote.project && remote.project.public) duplicates.push("existing project is public");
  if (remote.project) {
    const urls = remote.project.items.map((it) => it.content?.url).filter(Boolean);
    duplicates.push(...urls.filter((u, i) => urls.indexOf(u) !== i).map((u) => `duplicate project item ${u}`));
    const fieldNames = remote.project.fields.map((f) => f.name);
    duplicates.push(...fieldNames.filter((n, i) => fieldNames.indexOf(n) !== i).map((n) => `duplicate project field ${n}`));
  }

  const labelNames = new Set(remote.labels.map((l) => l.name));
  for (const l of m.labels) if (!labelNames.has(l.name)) ops.push({ op: "label.create", ...l });

  for (const ms of m.milestones) {
    const r = milestonesBy.map.get(ms.id);
    // Created open so issues can be assigned; closed after the issue phase.
    if (!r) ops.push({ op: "milestone.create", ...ms, state: "open" });
    if (ms.state === "closed" && (!r || r.state === "open")) ops.push({ op: "milestone.close", number: r?.number, id: ms.id });
  }

  for (const iss of m.issues) {
    const r = issuesBy.map.get(iss.id);
    if (!r) { ops.push({ op: "issue.create", ...iss }); if (iss.state === "closed") ops.push({ op: "issue.close", id: iss.id, comment: iss.closeComment }); continue; }
    const have = new Set(r.labels.map((l) => l.name));
    const missing = iss.labels.filter((l) => !have.has(l));
    if (missing.length) ops.push({ op: "issue.label", number: r.number, id: iss.id, labels: missing });
    if (iss.milestone && !r.milestone) ops.push({ op: "issue.milestone", number: r.number, id: iss.id, milestone: iss.milestone });
    if (iss.state === "closed" && r.state === "OPEN") ops.push({ op: "issue.close", number: r.number, id: iss.id, comment: iss.closeComment });
  }

  const p = remote.project;
  if (!p) ops.push({ op: "project.create", title: m.project.title });
  if (!p || !p.repos.includes(REPO)) ops.push({ op: "project.link", repo: REPO });
  const fieldNames = new Set((p?.fields || []).map((f) => f.name));
  for (const f of m.project.fields) if (!fieldNames.has(f.name)) ops.push({ op: "project.field.create", ...f });
  const urlOf = (id) => issuesBy.map.get(id)?.url;
  const items = new Map((p?.items || []).map((it) => [it.content?.url, it]));
  for (const iss of m.issues) {
    const it = items.get(urlOf(iss.id));
    if (!it) ops.push({ op: "project.item.add", id: iss.id });
    const values = Object.fromEntries((it?.fieldValues.nodes || []).filter((v) => v.field).map((v) => [v.field.name, v.text ?? v.number ?? v.name]));
    const want = { Track: iss.track, "Task ID": iss.id, Order: iss.order, ...(iss.state === "closed" ? { Status: "Done" } : {}) };
    for (const [field, value] of Object.entries(want)) if (values[field] !== value) ops.push({ op: "project.item.set", id: iss.id, field, value });
  }
  const viewNames = new Set((p?.views || []).map((v) => v.name));
  for (const v of m.project.views) if (!viewNames.has(v.name)) ops.push({ op: "project.view.create", ...v });
  return { ops, duplicates };
}

// ---------------------------------------------------------------- apply

// Each phase re-reads remote state, so an op may only depend on resources
// created in an earlier phase (e.g. issue.close needs the created issue's number).
const PHASES = ["label.", "milestone.create", "issue.create", "issue.label", "issue.milestone", "issue.close", "milestone.close", "project.create", "project.link", "project.field.", "project.item.add", "project.item.set", "project.view."];

function run(op, m, remote) {
  const issuesBy = indexByMarker(remote.issues, (i) => i.body).map;
  const p = remote.project;
  switch (op.op) {
    case "label.create": return ghWrite(["label", "create", op.name, "-R", REPO, "--color", op.color, "--description", op.description]);
    case "milestone.create": return ghWrite(["api", `repos/${REPO}/milestones`, "-f", `title=${op.title}`, "-f", `description=${op.description}`, "-f", `state=${op.state}`]);
    case "milestone.close": {
      const n = op.number ?? indexByMarker(remote.milestones, (x) => x.description).map.get(op.id).number;
      return ghWrite(["api", "-X", "PATCH", `repos/${REPO}/milestones/${n}`, "-f", "state=closed"]);
    }
    case "issue.create": {
      const args = ["issue", "create", "-R", REPO, "--title", op.title, "--body-file", "-"];
      for (const l of op.labels) args.push("--label", l);
      if (op.milestone) args.push("--milestone", op.milestone);
      return ghWrite(args, op.body);
    }
    case "issue.label": return ghWrite(["issue", "edit", String(op.number), "-R", REPO, "--add-label", op.labels.join(",")]);
    case "issue.milestone": return ghWrite(["issue", "edit", String(op.number), "-R", REPO, "--milestone", op.milestone]);
    case "issue.close": {
      const n = op.number ?? issuesBy.get(op.id).number;
      return ghWrite(["issue", "close", String(n), "-R", REPO, "--reason", "completed", "--comment", op.comment]);
    }
    case "project.create": return ghWrite(["project", "create", "--owner", OWNER, "--title", op.title, "--format", "json"]);
    case "project.link": return ghWrite(["project", "link", String(p.number), "--owner", OWNER, "--repo", REPO]);
    case "project.field.create": {
      const args = ["project", "field-create", String(p.number), "--owner", OWNER, "--name", op.name, "--data-type", op.type];
      if (op.options) args.push("--single-select-options", op.options.join(","));
      return ghWrite(args);
    }
    case "project.item.add": return ghWrite(["project", "item-add", String(p.number), "--owner", OWNER, "--url", issuesBy.get(op.id).url, "--format", "json"]);
    case "project.item.set": {
      const item = p.items.find((it) => it.content?.url === issuesBy.get(op.id).url);
      const field = p.fields.find((f) => f.name === op.field);
      const args = ["project", "item-edit", "--id", item.id, "--project-id", p.id, "--field-id", field.id];
      if (field.options) args.push("--single-select-option-id", field.options.find((o) => o.name === op.value).id);
      else if (typeof op.value === "number") args.push("--number", String(op.value));
      else args.push("--text", op.value);
      return ghWrite(args);
    }
    case "project.view.create": {
      const v = graphqlWrite("mutation($p:ID!,$n:String!,$l:ProjectV2ViewLayout!){createProjectV2View(input:{projectId:$p,name:$n,layout:$l}){projectV2View{id}}}", { p: p.id, n: op.name, l: op.layout });
      return graphqlWrite("mutation($v:ID!,$f:String!){updateProjectV2View(input:{viewId:$v,filter:$f}){projectV2View{id}}}", { v: v.createProjectV2View.projectV2View.id, f: op.filter });
    }
    default: throw new Error(`unknown op ${op.op}`);
  }
}

// Dependencies are injectable so the selftest can drive apply() against an
// in-memory remote; production uses the defaults.
function apply(m, { phases = PHASES, read = readRemote, exec = run, pause = sleep, log = console.log } = {}) {
  for (const phase of phases) {
    const remote = read();
    const { ops, duplicates } = diff(m, remote);
    if (duplicates.length) throw new Error(`stopped: ${duplicates.join("; ")}`);
    if (remote.project?.public) throw new Error("stopped: project is public");
    const todo = ops.filter((o) => o.op.startsWith(phase));
    let done = 0;
    for (const op of todo) {
      try { exec(op, m, remote); } catch (e) {
        // Partial failure: state is re-read on the next run; markers prevent duplicates.
        throw new Error(`failed at ${op.op} ${op.id ?? op.name ?? op.title ?? ""} after ${done}/${todo.length} in phase; re-run apply to resume.\n${String(e.stderr || e.message).trim().split("\n")[0]}`);
      }
      done++;
      pause(op.op.includes("create") || op.op.includes("add") ? 1000 : 250);
    }
    if (todo.length) log(`${phase.replace(/\.$/, "")}: ${todo.length} applied`);
  }
}

// ---------------------------------------------------------------- main

// Ops that alter an issue or project item that already exists remotely.
const touchesLive = (o) => o.number !== undefined || o.op === "project.item.set";
const planToken = (ops) => createHash("sha256").update(JSON.stringify(ops)).digest("hex").slice(0, 12);

function summary(ops) {
  const counts = {};
  for (const o of ops) counts[o.op] = (counts[o.op] || 0) + 1;
  return Object.entries(counts).map(([k, v]) => `  ${k} ${v}`).join("\n") || "  none";
}

const cmd = process.argv[2];
if (cmd === "manifest") {
  const source = process.argv.find((a) => a.startsWith("--source="))?.slice(9);
  if (!source) throw new Error("manifest requires --source=<owner/repo>");
  const m = buildManifest(source);
  writeFileSync(MANIFEST_PATH, JSON.stringify(m, null, 2) + "\n");
  const { errors, blockers } = validate(m);
  console.log(`manifest written: ${m.issues.length} issues, ${m.milestones.length} milestones, ${m.labels.length} labels`);
  console.log(errors.length ? `errors:\n  ${errors.join("\n  ")}` : "inventory: valid");
  if (blockers.length) console.log(`blockers:\n  ${blockers.join("\n  ")}`);
  process.exit(errors.length ? 1 : 0);
} else if (cmd === "plan" || cmd === "apply") {
  const m = JSON.parse(readFileSync(MANIFEST_PATH, "utf8"));
  const { errors, blockers } = validate(m);
  if (errors.length) throw new Error(`invalid manifest: ${errors.join("; ")}`);
  console.log(`destination: ${verifyDestination()}`);
  const t = (tr, st) => m.issues.filter((i) => i.track === tr && (!st || i.state === st)).length;
  console.log(`inventory: product ${t("Product")} (closed ${t("Product", "closed")}), automation ${t("Automation")} (closed ${t("Automation", "closed")}), backlog ${t("Backlog")}, total ${m.issues.length}; milestones ${m.milestones.length} (closed ${m.milestones.filter((x) => x.state === "closed").length}); labels ${m.labels.length}`);
  const remote = readRemote();
  const { ops, duplicates } = diff(m, remote);
  console.log(`remote now: issues ${remote.issues.length}, milestones ${remote.milestones.length}, labels ${remote.labels.length}, project ${remote.project ? `#${remote.project.number}` : "none"}`);
  console.log(`duplicates/conflicts: ${duplicates.length ? duplicates.join("; ") : "none"}`);
  console.log(`blockers: ${blockers.length ? blockers.join("; ") : "none"}`);
  console.log(`proposed remote changes (${ops.length}):\n${summary(ops)}`);
  const live = ops.filter(touchesLive);
  if (live.length) console.log(`changes to existing live issues/items (${live.length}):\n${live.map((o) => `  ${o.op} ${o.id ?? ""} ${o.field ? `${o.field}=${o.value}` : ""}`.trimEnd()).join("\n")}`);
  const token = planToken(ops);
  if (ops.length) console.log(`confirm token: ${token}`);
  if (cmd === "apply") {
    const given = process.argv.find((a) => a.startsWith("--confirm="))?.slice(10);
    if (!ops.length) { console.log("nothing to apply"); process.exit(0); }
    if (given !== token) throw new Error("apply refused: pass --confirm=<token> from a reviewed `plan` of this exact remote state");
    if (blockers.length || duplicates.length) throw new Error("apply refused: resolve blockers and duplicates first");
    WRITES_ENABLED = true;
    apply(m);
    WRITES_ENABLED = false;
    const after = diff(m, readRemote());
    console.log(`verification: ${after.ops.length} outstanding changes, ${after.duplicates.length} duplicates`);
  }
} else if (cmd === "selftest") {
  // Offline: proves writes are refused outside apply and mutating reads are refused.
  const expectRefused = (fn, label) => {
    try { fn(); console.log(`FAIL ${label}: not refused`); process.exitCode = 1; }
    catch (e) { console.log(`${/^refused:/.test(e.message) ? "pass" : "FAIL"} ${label}`); if (!/^refused:/.test(e.message)) process.exitCode = 1; }
  };
  expectRefused(() => ghWrite(["issue", "create", "-R", REPO, "--title", "x"]), "ghWrite blocked outside apply");
  expectRefused(() => graphqlWrite("mutation{x}"), "graphqlWrite blocked outside apply");
  expectRefused(() => gh(["api", "-X", "PATCH", `repos/${REPO}/milestones/1`]), "REST mutation via read path");
  expectRefused(() => gh(["api", "graphql", "-f", "query=mutation{x}"]), "GraphQL mutation via read path");
  const m = JSON.parse(readFileSync(MANIFEST_PATH, "utf8"));
  const { errors } = validate(m);
  console.log(`${errors.length ? "FAIL" : "pass"} manifest validation (${m.issues.length} issues, ${new Set(m.issues.map((i) => i.id)).size} unique IDs)`);
  const fake = { labels: [], milestones: [], issues: [{ number: 1, title: "x", body: `${marker("W01-T01")}`, state: "OPEN", labels: [], milestone: null }, { number: 2, title: "y", body: `${marker("W01-T01")}`, state: "OPEN", labels: [], milestone: null }], project: null };
  const d = diff(m, fake).duplicates;
  console.log(`${d.some((x) => x.includes("W01-T01")) ? "pass" : "FAIL"} duplicate marker detection`);
  const sim = { labels: [], milestones: [], issues: m.issues.map((i, n) => ({ number: n + 1, title: i.title, body: i.body, state: i.state.toUpperCase(), labels: i.labels.map((name) => ({ name })), milestone: i.milestone ? { title: i.milestone } : null })), project: null };
  console.log(`${diff(m, sim).ops.some((o) => o.op === "issue.create") ? "FAIL" : "pass"} no re-create when all issues exist`);

  // Regression (AUT-06 run 1): issue.close resolved the issue number from a
  // snapshot taken before the issue was created in the same phase.
  // The fake executor mirrors run(): close looks the issue up in the snapshot.
  const simulate = (phases) => {
    const store = { labels: [], milestones: [], issues: [], project: null };
    const read = () => structuredClone(store);
    const exec = (op, _m, snap) => {
      if (op.op === "issue.create") {
        store.issues.push({ number: store.issues.length + 1, title: op.title, body: op.body, state: "OPEN", labels: op.labels.map((name) => ({ name })), milestone: op.milestone ? { title: op.milestone } : null });
      } else if (op.op === "issue.close") {
        const n = op.number ?? indexByMarker(snap.issues, (i) => i.body).map.get(op.id).number;
        store.issues.find((i) => i.number === n).state = "CLOSED";
      }
    };
    try {
      apply(m, { phases: phases.filter((p) => p.startsWith("issue.")), read, exec, pause: () => {}, log: () => {} });
      const closed = store.issues.filter((i) => i.state === "CLOSED").length;
      return { ok: true, created: store.issues.length, closed };
    } catch (e) { return { ok: false, error: e.message.split("\n")[0] }; }
  };
  const old = simulate(["issue."]);
  console.log(`${!old.ok && /issue\.close \S+/.test(old.error) ? "pass" : "FAIL"} regression: old single issue phase reproduces stale-state failure`);
  const fixed = simulate(PHASES);
  const wantClosed = m.issues.filter((i) => i.state === "closed").length;
  const okFixed = fixed.ok && fixed.created === m.issues.length && fixed.closed === wantClosed;
  console.log(`${okFixed ? "pass" : "FAIL"} regression: split phases create ${fixed.created}/${m.issues.length}, close ${fixed.closed}/${wantClosed}`);
  if (!okFixed || old.ok) process.exitCode = 1;

  const a = [{ op: "issue.close", number: 1, id: "W02-T04" }];
  const tokOk = planToken(a) === planToken(structuredClone(a)) && planToken(a) !== planToken([{ ...a[0], id: "W02-T05" }]);
  console.log(`${tokOk ? "pass" : "FAIL"} confirm token is stable and plan-specific`);
  console.log(`${touchesLive(a[0]) && touchesLive({ op: "project.item.set" }) && !touchesLive({ op: "issue.create" }) ? "pass" : "FAIL"} live-change detection`);
  if (!tokOk) process.exitCode = 1;
} else {
  console.log("usage: node scripts/github/migrate.mjs manifest|plan|apply --confirm=<token>|selftest");
  process.exit(2);
}
