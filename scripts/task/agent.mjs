#!/usr/bin/env node
// Reality Explorer — fixed-verb wrapper for unattended task execution (AUT-12).
//
//   agent.mjs commit <TASK-ID> <type> <subject>   stdin: optional Co-Authored-By / Claude-Session lines
//   agent.mjs push   <TASK-ID>
//   agent.mjs label  <TASK-ID> agent:claimed|status:blocked
//   agent.mjs pr     <TASK-ID> <title>            stdin: PR body
//   agent.mjs ci     <TASK-ID> | --pr <number>    read-only
//
// Exactly these verbs; no merge, delete, force, status:ready, or arbitrary
// command. Every argument is validated against a strict pattern and passed to
// git/gh as an argv array (never a shell). Mutating verbs first verify: the
// repository identity, maintainer authorization (open issue labelled
// status:ready BY the maintainer, not status:blocked), branch ownership (the
// current branch is claude/<id> and this checkout holds the claim marker that
// claim.mjs wrote), and wrapper integrity (the wrapper, its sibling scripts,
// permissions and CLAUDE.md equal origin/main and are unmodified). Commits
// refuse sensitive paths, so the wrapper cannot be used to change itself.
// Exit: 0 ok; 1 CI failed; 2 invalid arguments; 3 refused; 4 CI pending.

import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { markerPath } from "./claim.mjs";
import { LABELS, OWNER, REPO, api, apiPages, claimBranch, latestLabelActor, taskIdOf } from "./status.mjs";

export const VERBS = ["commit", "push", "label", "pr", "ci"];
const OPERATIONAL_LABELS = [LABELS.claimed, LABELS.blocked]; // never status:ready
const TYPES = ["feat", "fix", "docs", "style", "refactor", "perf", "test", "build", "ci", "chore", "revert"];
const ID_RE = /^[A-Z0-9]+-[A-Za-z0-9]+$/;
const TEXT_RE = /^[^\s-][^\r\n\0]{0,99}$/; // no leading option dash, one line
const TRAILER_RE = /^(Co-Authored-By|Claude-Session): [^\r\n\0]{1,200}$/;
const GUARDED = ["scripts/task/agent.mjs", "scripts/task/claim.mjs", "scripts/task/status.mjs", ".claude/settings.json", "CLAUDE.md"];
const SENSITIVE = [/^\.claude\//, /^\.github\//, /^scripts\//, /^package(-lock)?\.json$/, /^(next|eslint)\.config\.[mc]?[jt]s$/, /^tsconfig\.json$/, /^(CLAUDE|AGENTS)\.md$/, /^eslint-suppressions\.json$/, /(^|\/)\.env/];

class Refuse extends Error {
  constructor(message, code = 3) { super(message); this.code = code; }
}
const need = (cond, message, code = 3) => { if (!cond) throw new Refuse(message, code); };

export const isSensitivePath = (p) => SENSITIVE.some((re) => re.test(p));

// `git status --porcelain=v1 -z` -> every path touched (both sides of renames/copies).
export function changedPaths(porcelainZ) {
  const parts = porcelainZ.split("\0").filter(Boolean);
  const out = [];
  for (let i = 0; i < parts.length; i++) {
    out.push(parts[i].slice(3));
    if (/^[RC]/.test(parts[i])) out.push(parts[++i]);
  }
  return out;
}

function defaultDeps(cwd = process.cwd()) {
  return {
    cwd,
    remotes: [`https://github.com/${OWNER}/reality-explorer`, `https://github.com/${OWNER}/reality-explorer.git`],
    guarded: GUARDED,
    git: (args, input) => execFileSync("git", args, { cwd, input, encoding: "utf8", stdio: [input === undefined ? "ignore" : "pipe", "pipe", "pipe"] }).trim(),
    get: api,
    pages: apiPages,
    post: (path, body) => JSON.parse(execFileSync("gh", ["api", "-X", "POST", path, "--input", "-"], { input: JSON.stringify(body), encoding: "utf8" })),
    stdin: () => { try { return readFileSync(0, "utf8"); } catch { return ""; } },
  };
}

const gitOk = (d, args) => { try { d.git(args); return true; } catch { return false; } };

function verifyRepository(d) {
  need(d.remotes.includes(d.git(["remote", "get-url", "origin"])), "origin is not the Reality Explorer repository");
}

function authorize(d, id) {
  const hits = d.pages(`${REPO}/issues?state=open`).filter((i) => !i.pull_request && taskIdOf(i.title) === id);
  need(hits.length === 1, `task issue ${id} not found among open issues, or ambiguous`);
  const issue = hits[0];
  const labels = new Set(issue.labels.map((l) => l.name));
  need(labels.has(LABELS.ready), `${id} is not ${LABELS.ready}`);
  need(!labels.has(LABELS.blocked), `${id} is ${LABELS.blocked}`);
  const actor = latestLabelActor(d.pages(`${REPO}/issues/${issue.number}/events`), LABELS.ready);
  need(actor === OWNER, `${LABELS.ready} was not applied by the maintainer`);
  return issue;
}

function verifyOwnership(d, id) {
  const branch = claimBranch(id);
  need(d.git(["rev-parse", "--abbrev-ref", "HEAD"]) === branch, `current branch is not ${branch}`);
  const marker = markerPath(d.cwd, id);
  need(existsSync(marker), `no local claim marker for ${id}: this checkout did not win the claim`);
  const sha = readFileSync(marker, "utf8").trim();
  need(/^[0-9a-f]{40}$/.test(sha) && gitOk(d, ["merge-base", "--is-ancestor", sha, "HEAD"]), "claim marker is not an ancestor of HEAD");
  need(d.git(["log", "-1", "--format=%B", sha]).includes(`Refs: ${id}`), "claim commit does not belong to this task");
  const remote = d.git(["ls-remote", "--heads", "origin", `refs/heads/${branch}`]).split(/\s/)[0];
  need(remote, `remote claim ${branch} does not exist`);
  need(remote === sha || gitOk(d, ["merge-base", "--is-ancestor", remote, "HEAD"]), "remote branch diverged from this checkout's claim");
  return { branch, remote };
}

function verifyIntegrity(d) {
  if (!d.guarded.length) return;
  d.git(["fetch", "-q", "origin", "main"]);
  need(gitOk(d, ["diff", "--quiet", "origin/main", "HEAD", "--", ...d.guarded]), "wrapper, scripts, permissions or CLAUDE.md differ from origin/main");
  need(gitOk(d, ["diff", "--quiet", "HEAD", "--", ...d.guarded]), "guarded files have uncommitted changes");
}

function preflight(d, id) {
  need(ID_RE.test(id ?? ""), "invalid task ID", 2);
  verifyRepository(d);
  const issue = authorize(d, id);
  const own = verifyOwnership(d, id);
  verifyIntegrity(d);
  return { issue, ...own };
}

function commit(d, [id, type, subject, ...extra]) {
  need(!extra.length && TYPES.includes(type) && TEXT_RE.test(subject ?? "") && subject.length <= 72, "usage: commit <TASK-ID> <type> <subject>", 2);
  const trailers = d.stdin().split("\n").map((l) => l.trim()).filter(Boolean);
  need(trailers.every((l) => TRAILER_RE.test(l)), "stdin may only carry Co-Authored-By / Claude-Session trailers", 2);
  preflight(d, id);
  const bad = changedPaths(d.git(["status", "--porcelain=v1", "-z", "--untracked-files=all"])).filter(isSensitivePath);
  need(!bad.length, `sensitive paths need owner authorization: ${bad.join(", ")}`);
  d.git(["add", "-A"]);
  need(!gitOk(d, ["diff", "--cached", "--quiet"]), "nothing to commit");
  const message = `${type}(${id.toLowerCase()}): ${subject}\n\nRefs: ${id}\n${trailers.length ? `${trailers.join("\n")}\n` : ""}`;
  d.git(["commit", "-q", "-F", "-"], message);
  return `committed ${d.git(["rev-parse", "HEAD"])}`;
}

function push(d, [id, ...extra]) {
  need(!extra.length, "usage: push <TASK-ID>", 2);
  const { branch } = preflight(d, id);
  try {
    d.git(["push", "-q", "origin", `HEAD:refs/heads/${branch}`]); // never forced
  } catch {
    throw new Refuse(`push to ${branch} rejected (non-fast-forward or not permitted)`);
  }
  return `pushed ${branch} ${d.git(["rev-parse", "HEAD"])}`;
}

function label(d, [id, name, ...extra]) {
  need(!extra.length && OPERATIONAL_LABELS.includes(name), `usage: label <TASK-ID> ${OPERATIONAL_LABELS.join("|")}`, 2);
  const { issue } = preflight(d, id);
  d.post(`${REPO}/issues/${issue.number}/labels`, { labels: [name] });
  return `labelled #${issue.number} ${name}`;
}

function pr(d, [id, title, ...extra]) {
  need(!extra.length && /^(feat|fix|docs|style|refactor|perf|test|build|ci|chore|revert)(\([a-z0-9._/-]+\))?!?: [^ ].{0,90}$/.test(title ?? "") && TEXT_RE.test(title), "usage: pr <TASK-ID> <conventional title>", 2);
  const body = d.stdin().slice(0, 60000);
  need(!body.includes("\0"), "invalid PR body", 2);
  const { issue, branch, remote } = preflight(d, id);
  need(remote === d.git(["rev-parse", "HEAD"]), "push the current HEAD before opening the PR");
  const open = d.pages(`${REPO}/pulls?state=open&head=${OWNER}:${branch}`);
  need(!open.length, `an open PR already exists for ${branch}: #${open[0]?.number}`);
  const tail = [`Refs: ${id}`, `Closes #${issue.number}`].filter((l) => !body.includes(l));
  const created = d.post(`${REPO}/pulls`, { title, head: branch, base: "main", body: `${body.trimEnd()}\n\n${tail.join("\n")}\n` });
  return `opened ${created.html_url ?? created.number}`;
}

function ci(d, args) {
  const byPr = args[0] === "--pr";
  need(byPr ? args.length === 2 && /^[1-9]\d{0,6}$/.test(args[1]) : args.length === 1 && ID_RE.test(args[0] ?? ""), "usage: ci <TASK-ID> | ci --pr <number>", 2);
  verifyRepository(d);
  let pull;
  if (byPr) pull = d.get(`${REPO}/pulls/${args[1]}`);
  else {
    [pull] = d.pages(`${REPO}/pulls?state=open&head=${OWNER}:${claimBranch(args[0])}`);
    need(pull, `no open PR for ${claimBranch(args[0])}`);
  }
  const sha = pull.head.sha;
  const runs = d.get(`${REPO}/commits/${sha}/check-runs?per_page=100`).check_runs;
  const lines = runs.map((r) => `${r.name}:${r.status}:${r.conclusion ?? "-"}`);
  const pending = !runs.length || runs.some((r) => r.status !== "completed");
  const failed = runs.some((r) => r.status === "completed" && !["success", "neutral", "skipped"].includes(r.conclusion));
  const out = `PR #${pull.number} head ${sha}\n${lines.join("\n")}`;
  if (failed) throw Object.assign(new Refuse(`${out}\nCI: FAILED`, 1));
  if (pending) throw Object.assign(new Refuse(`${out}\nCI: PENDING`, 4));
  return `${out}\nCI: PASSED`;
}

const PREFIX = { 1: "", 2: "invalid: ", 4: "" }; // CI results are reported verbatim
const HANDLERS = { commit, push, label, pr, ci };

export function run(argv, d = defaultDeps()) {
  const [verb, ...args] = argv;
  if (!Object.hasOwn(HANDLERS, verb)) return { code: 2, out: `usage: agent.mjs <${VERBS.join("|")}> ...` };
  try {
    return { code: 0, out: HANDLERS[verb](d, args) };
  } catch (e) {
    if (e instanceof Refuse) return { code: e.code, out: (PREFIX[e.code] ?? "refused: ") + e.message };
    return { code: 3, out: `refused: ${String(e.stderr || e.message).trim().split("\n")[0]}` };
  }
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const r = run(process.argv.slice(2));
  (r.code === 0 ? console.log : console.error)(r.out);
  process.exit(r.code);
}
