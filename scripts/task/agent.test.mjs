import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { VERBS, changedPaths, isSensitivePath, run } from "./agent.mjs";
import { claim } from "./claim.mjs";

const M = "StefanNieuwenhuis";
const env = { ...process.env, GIT_AUTHOR_NAME: "t", GIT_AUTHOR_EMAIL: "t@example.invalid", GIT_COMMITTER_NAME: "t", GIT_COMMITTER_EMAIL: "t@example.invalid", GIT_CONFIG_GLOBAL: "/dev/null", GIT_CONFIG_SYSTEM: "/dev/null" };
Object.assign(process.env, env);
const git = (cwd, ...a) => execFileSync("git", a, { cwd, env, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).trim();
const CI_RE = /^(feat|fix|docs|style|refactor|perf|test|build|ci|chore|revert)(\([a-z0-9._/-]+\))?!?: [^ ].*$/;

// Fixture: bare remote + a claimed checkout on claude/w02-t05, with an in-memory GitHub.
function fixture({ labels = ["status:ready"], readyBy = M, pulls = [], checks = [] } = {}) {
  const root = mkdtempSync(join(tmpdir(), "agent-"));
  const bare = join(root, "remote.git");
  git(root, "init", "-q", "--bare", "-b", "main", bare);
  const seed = join(root, "seed");
  git(root, "clone", "-q", bare, seed);
  git(seed, "commit", "-q", "--allow-empty", "-m", "chore: seed");
  git(seed, "push", "-q", "origin", "HEAD:main");
  const work = join(root, "work");
  git(root, "clone", "-q", bare, work);
  const c = claim({ id: "W02-T05", cwd: work });
  git(work, "switch", "-q", "-c", "claude/w02-t05", c.sha);
  const calls = [];
  const d = {
    cwd: work, remotes: [bare], guarded: [],
    git: (args, input) => execFileSync("git", args, { cwd: work, env, input, encoding: "utf8", stdio: [input === undefined ? "ignore" : "pipe", "pipe", "pipe"] }).trim(),
    pages: (path) => {
      calls.push(["GET", path]);
      if (path.includes("/events")) return [{ event: "labeled", label: { name: "status:ready" }, actor: { login: readyBy } }];
      if (path.includes("/pulls?")) return pulls;
      return [{ number: 7, title: "[W02-T05] t", state: "open", labels: labels.map((name) => ({ name })) }, { number: 8, title: "[W02-T06] u", state: "open", labels: [{ name: "status:ready" }] }];
    },
    get: (path) => { calls.push(["GET", path]); return path.includes("/check-runs") ? { check_runs: checks } : { number: 141, head: { sha: "a".repeat(40) } }; },
    post: (path, body) => { calls.push(["POST", path, body]); return { html_url: "https://example.invalid/pr/1" }; },
    stdin: () => "",
  };
  return { root, work, bare, d, calls, c, done: () => rmSync(root, { recursive: true, force: true }) };
}
const edit = (f, name = "file.txt", text = "x\n") => { mkdirSync(join(f.work, name, ".."), { recursive: true }); writeFileSync(join(f.work, name), text); };
const posts = (f) => f.calls.filter((c) => c[0] === "POST");

test("verb set is fixed: no merge, delete, force, shell, or exec primitives", () => {
  assert.deepEqual(VERBS, ["commit", "push", "label", "pr", "ci"]);
  const src = readFileSync(join(import.meta.dirname, "agent.mjs"), "utf8");
  assert.doesNotMatch(src, /shell\s*:|\bexec\(|execSync|spawn\(|--force|--delete|"merge"|"DELETE"|"PUT"/);
  for (const v of ["merge", "delete", "exec", "sh", "force-push", ""]) assert.equal(run([v], {}).code, 2);
  assert.equal(run([], {}).code, 2);
});

test("commit: authorized, owned, conventional, trailer-checked", () => {
  const f = fixture();
  try {
    edit(f);
    f.d.stdin = () => "Co-Authored-By: A <a@example.invalid>\nClaude-Session: https://example.invalid/s\n";
    const r = run(["commit", "W02-T05", "feat", "add the file"], f.d);
    assert.equal(r.code, 0, r.out);
    const msg = git(f.work, "log", "-1", "--format=%B");
    assert.match(msg.split("\n")[0], CI_RE);
    assert.match(msg, /^feat\(w02-t05\): add the file\n\nRefs: W02-T05\nCo-Authored-By: .*\nClaude-Session: /);
    assert.equal(posts(f).length, 0);
  } finally { f.done(); }
});

test("commit: rejects bad arguments before any git or REST access", () => {
  const f = fixture();
  try {
    edit(f);
    const bad = [["W02-T05", "wip", "x"], ["W02-T05", "feat", "-rf"], ["W02-T05", "feat", "a\nb"], ["W02-T05", "feat", ""], ["W02-T05", "feat", "x".repeat(73)], ["w02-t05", "feat", "x"], ["W02-T05; rm", "feat", "x"], ["W02-T05", "feat", "x", "extra"]];
    for (const a of bad) assert.equal(run(["commit", ...a], f.d).code, 2, a.join("|"));
    f.d.stdin = () => "Signed-off-by: x\n";
    assert.equal(run(["commit", "W02-T05", "feat", "x"], f.d).code, 2);
    assert.equal(f.calls.length, 0);
    assert.equal(git(f.work, "log", "--oneline").split("\n").length, 2); // seed + claim only
  } finally { f.done(); }
});

test("commit: refuses unauthorized tasks (not ready, blocked, ready by someone else, unknown)", () => {
  for (const o of [{ labels: [] }, { labels: ["status:ready", "status:blocked"] }, { readyBy: "someone-else" }]) {
    const f = fixture(o);
    try { edit(f); assert.equal(run(["commit", "W02-T05", "feat", "x"], f.d).code, 3); } finally { f.done(); }
  }
  const f = fixture();
  try { edit(f); assert.equal(run(["commit", "W09-T09", "feat", "x"], f.d).code, 3); } finally { f.done(); }
});

test("commit: refuses without ownership (other branch, no claim marker, other repository)", () => {
  let f = fixture();
  try { edit(f); git(f.work, "switch", "-q", "-c", "claude/other"); assert.match(run(["commit", "W02-T05", "feat", "x"], f.d).out, /not claude\/w02-t05/); } finally { f.done(); }
  f = fixture();
  try { edit(f); rmSync(join(f.work, ".git", "aut-claim-W02-T05")); assert.match(run(["commit", "W02-T05", "feat", "x"], f.d).out, /did not win the claim/); } finally { f.done(); }
  f = fixture();
  try { edit(f); f.d.remotes = ["https://github.com/other/repo"]; assert.match(run(["commit", "W02-T05", "feat", "x"], f.d).out, /not the Reality Explorer/); } finally { f.done(); }
});

test("commit: sensitive paths (wrapper, permissions, workflows, secrets, deps) are refused", () => {
  assert.deepEqual(changedPaths(" M a.txt\0R  new.txt\0old.txt\0?? b/c.txt\0"), ["a.txt", "new.txt", "old.txt", "b/c.txt"]);
  for (const p of [".claude/settings.json", "scripts/task/agent.mjs", ".github/workflows/ci.yml", "package.json", "package-lock.json", "CLAUDE.md", "AGENTS.md", "tsconfig.json", "next.config.ts", "eslint.config.mjs", ".env", "app/.env.local"]) assert.ok(isSensitivePath(p), p);
  for (const p of ["app/page.tsx", "content/journeys/index.ts", "docs/x.md"]) assert.ok(!isSensitivePath(p), p);
  for (const p of [".claude/skills/x.md", "scripts/task/agent.mjs", ".env.local"]) {
    const f = fixture();
    try {
      edit(f, p);
      const r = run(["commit", "W02-T05", "feat", "x"], f.d);
      assert.equal(r.code, 3);
      assert.match(r.out, /sensitive paths/);
      assert.equal(git(f.work, "log", "--oneline").split("\n").length, 2);
    } finally { f.done(); }
  }
});

test("commit: nothing to commit is refused; wrapper integrity guards", () => {
  const f = fixture();
  try {
    assert.match(run(["commit", "W02-T05", "feat", "x"], f.d).out, /nothing to commit/);
    // Integrity: guarded file differing from origin/main blocks mutation.
    f.d.guarded = ["guard.txt"];
    edit(f, "guard.txt", "tampered\n");
    git(f.work, "add", "-A");
    git(f.work, "commit", "-q", "-m", "chore: t");
    assert.match(run(["push", "W02-T05"], f.d).out, /differ from origin\/main/);
    assert.equal(git(f.bare, "rev-parse", "refs/heads/claude/w02-t05"), f.c.sha); // nothing pushed
  } finally { f.done(); }
});

test("push: fast-forward only, to the claim branch only; diverged remote is rejected", () => {
  const f = fixture();
  try {
    edit(f);
    assert.equal(run(["commit", "W02-T05", "feat", "x"], f.d).code, 0);
    const r = run(["push", "W02-T05"], f.d);
    assert.equal(r.code, 0, r.out);
    assert.equal(git(f.bare, "rev-parse", "refs/heads/claude/w02-t05"), git(f.work, "rev-parse", "HEAD"));
    assert.equal(git(f.bare, "rev-parse", "main"), git(f.work, "rev-parse", "origin/main"));
    assert.equal(run(["push", "W02-T05", "extra"], f.d).code, 2);
    // Someone else advances the remote claim: our push is rejected, never forced.
    const other = join(f.root, "other");
    git(f.root, "clone", "-q", "-b", "claude/w02-t05", f.bare, other);
    git(other, "commit", "-q", "--allow-empty", "-m", "chore: other");
    git(other, "push", "-q", "origin", "HEAD");
    const theirs = git(f.bare, "rev-parse", "refs/heads/claude/w02-t05");
    edit(f, "more.txt");
    assert.equal(run(["commit", "W02-T05", "feat", "y"], f.d).code, 3); // ownership: remote diverged
    git(f.work, "add", "-A");
    git(f.work, "commit", "-q", "-m", "feat: y");
    assert.match(run(["push", "W02-T05"], f.d).out, /diverged/);
    assert.equal(git(f.bare, "rev-parse", "refs/heads/claude/w02-t05"), theirs);
  } finally { f.done(); }
});

test("label: only agent:claimed and status:blocked, add-only, never status:ready", () => {
  const f = fixture();
  try {
    for (const name of ["agent:claimed", "status:blocked"]) {
      assert.equal(run(["label", "W02-T05", name], f.d).code, 0);
    }
    assert.deepEqual(posts(f).map((p) => p.slice(1)), [["repos/StefanNieuwenhuis/reality-explorer/issues/7/labels", { labels: ["agent:claimed"] }], ["repos/StefanNieuwenhuis/reality-explorer/issues/7/labels", { labels: ["status:blocked"] }]]);
    const n = f.calls.length;
    for (const name of ["status:ready", "bug", "-x", "agent:claimed,status:ready", ""]) assert.equal(run(["label", "W02-T05", name], f.d).code, 2, name);
    assert.equal(run(["label", "W02-T05", "agent:claimed", "remove"], f.d).code, 2);
    assert.equal(f.calls.length, n); // rejected before any REST call
  } finally { f.done(); }
});

test("pr: targets main from the claim branch, appends Refs/Closes, one PR only", () => {
  const f = fixture();
  try {
    edit(f);
    run(["commit", "W02-T05", "feat", "x"], f.d);
    assert.match(run(["pr", "W02-T05", "feat(w02-t05): x"], f.d).out, /push the current HEAD/);
    run(["push", "W02-T05"], f.d);
    f.d.stdin = () => "## Summary\nbody\n";
    const r = run(["pr", "W02-T05", "feat(w02-t05): add the file"], f.d);
    assert.equal(r.code, 0, r.out);
    const [, path, body] = posts(f)[0];
    assert.equal(path, "repos/StefanNieuwenhuis/reality-explorer/pulls");
    assert.deepEqual({ ...body, body: undefined }, { title: "feat(w02-t05): add the file", head: "claude/w02-t05", base: "main", body: undefined });
    assert.match(body.body, /^## Summary\nbody\n\nRefs: W02-T05\nCloses #7\n$/);
    for (const t of ["not conventional", "feat: ", "-x: y", "feat(w02-t05): a\nb"]) assert.equal(run(["pr", "W02-T05", t], f.d).code, 2, t);
    f.d.pages = (p) => (p.includes("/pulls?") ? [{ number: 99 }] : fixture().d.pages(p)); // existing PR
    const dup = fixture({ pulls: [{ number: 99 }] });
    try {
      edit(dup); run(["commit", "W02-T05", "feat", "x"], dup.d); run(["push", "W02-T05"], dup.d);
      assert.match(run(["pr", "W02-T05", "feat(w02-t05): again"], dup.d).out, /already exists/);
      assert.equal(posts(dup).length, 0);
    } finally { dup.done(); }
  } finally { f.done(); }
});

test("ci: read-only; reports passed, pending, failed; validates arguments", () => {
  const ok = (name, conclusion) => ({ name, status: "completed", conclusion });
  const cases = [[[ok("Quality", "success"), ok("Conventions", "skipped")], 0, /CI: PASSED/], [[ok("Quality", "failure")], 1, /CI: FAILED/], [[{ name: "Quality", status: "in_progress", conclusion: null }], 4, /CI: PENDING/], [[], 4, /PENDING/]];
  for (const [checks, code, re] of cases) {
    const f = fixture({ checks });
    try {
      const r = run(["ci", "--pr", "141"], f.d);
      assert.equal(r.code, code);
      assert.match(r.out, re);
      assert.equal(posts(f).length, 0);
    } finally { f.done(); }
  }
  const f = fixture({ pulls: [], checks: [] });
  try {
    assert.match(run(["ci", "W02-T05"], f.d).out, /no open PR/);
    for (const a of [["--pr"], ["--pr", "0"], ["--pr", "1; x"], ["--pr", "1", "2"], ["w02"], []]) assert.equal(run(["ci", ...a], f.d).code, 2, a.join(" "));
  } finally { f.done(); }
});
