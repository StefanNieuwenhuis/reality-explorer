import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync, spawn } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { claim, claimMessage } from "./claim.mjs";
import { claimBranch } from "./status.mjs";

const env = { ...process.env, GIT_AUTHOR_NAME: "t", GIT_AUTHOR_EMAIL: "t@example.invalid", GIT_COMMITTER_NAME: "t", GIT_COMMITTER_EMAIL: "t@example.invalid", GIT_CONFIG_GLOBAL: "/dev/null", GIT_CONFIG_SYSTEM: "/dev/null" };
// The in-process claim() call reads process.env: give it a throwaway identity (CI runners have none).
Object.assign(process.env, env);
const git = (cwd, ...a) => execFileSync("git", a, { cwd, env, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).trim();

function fixture() {
  const root = mkdtempSync(join(tmpdir(), "claim-"));
  const bare = join(root, "remote.git");
  git(root, "init", "-q", "--bare", "-b", "main", bare);
  const seed = join(root, "seed");
  git(root, "clone", "-q", bare, seed);
  git(seed, "commit", "-q", "--allow-empty", "-m", "chore: seed");
  git(seed, "push", "-q", "origin", "HEAD:main");
  const clones = ["a", "b"].map((n) => { const d = join(root, n); git(root, "clone", "-q", bare, d); return d; });
  return { root, bare, clones, main: git(seed, "rev-parse", "HEAD") };
}
const run = (cwd, id) => new Promise((res) => {
  const p = spawn("node", [join(import.meta.dirname, "claim.mjs"), id], { cwd, env });
  let out = "", err = "";
  p.stdout.on("data", (d) => (out += d)); p.stderr.on("data", (d) => (err += d));
  p.on("close", (code) => res({ code, out: out.trim(), err: err.trim() }));
});

test("concurrent claims: exactly one wins, remote points at the winner, loser is refused", async () => {
  const f = fixture();
  try {
    const [r1, r2] = await Promise.all(f.clones.map((c) => run(c, "W02-T05")));
    const codes = [r1.code, r2.code].sort();
    assert.deepEqual(codes, [0, 3]);
    const win = r1.code === 0 ? r1 : r2;
    const sha = win.out.split(" ")[2];
    assert.equal(win.out.split(" ")[1], "claude/w02-t05");
    assert.equal(git(f.bare, "rev-parse", "refs/heads/claude/w02-t05"), sha);
    assert.equal(git(f.bare, "rev-parse", "refs/heads/main"), f.main); // main untouched
    assert.equal(git(f.bare, "rev-parse", `${sha}^`), f.main); // claim commit parent is main
    assert.match((r1.code === 3 ? r1 : r2).err, /claim refused/);
    // A later claim never overwrites or takes over.
    const late = await run(f.clones[0], "W02-T05");
    assert.equal(late.code, 3);
    assert.match(late.err, /claim exists/);
    assert.equal(git(f.bare, "rev-parse", "refs/heads/claude/w02-t05"), sha);
  } finally { rmSync(f.root, { recursive: true, force: true }); }
});

test("claim commits are unique even for the same task and base", () => {
  const f = fixture();
  try {
    const a = claim({ id: "AUT-13", cwd: f.clones[0] });
    const b = claim({ id: "AUT-14", cwd: f.clones[1] });
    assert.ok(a.ok && b.ok);
    assert.notEqual(a.sha, b.sha);
    assert.notEqual(claimMessage("AUT-13", "n1"), claimMessage("AUT-13", "n2"));
  } finally { rmSync(f.root, { recursive: true, force: true }); }
});

test("invalid IDs and a failing remote fail closed", () => {
  const f = fixture();
  try {
    assert.equal(claim({ id: "bad id", cwd: f.clones[0] }).code, 2);
    assert.equal(claim({ id: "W02-T05", cwd: f.clones[0], remote: "nope" }).ok, false);
  } finally { rmSync(f.root, { recursive: true, force: true }); }
});

test("claim branch and commit subject satisfy the CI naming conventions", () => {
  const ci = readFileSync(join(import.meta.dirname, "../../.github/workflows/ci.yml"), "utf8");
  const [branchRe, commitRe] = [...ci.matchAll(/^\s*re='(.+)'$/gm)].map((m) => new RegExp(m[1]));
  for (const id of ["W02-T05", "AUT-07a", "AUT-12"]) {
    assert.match(claimBranch(id), branchRe);
    assert.match(claimMessage(id, "x").split("\n")[0], commitRe);
  }
});
