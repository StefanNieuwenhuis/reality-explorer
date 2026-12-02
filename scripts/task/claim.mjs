#!/usr/bin/env node
// Reality Explorer — exclusive task claim by atomic Git push (AUT-12).
//
//   node scripts/task/claim.mjs <TASK-ID> [--remote origin]
//
// Pushes one unique, empty claim commit (parent: <remote>/main) to the
// deterministic ref refs/heads/claude/<task-id> WITHOUT force. The remote
// accepts a create only when the ref does not exist, so exactly one of any
// number of concurrent claimers wins. Ownership is then verified by reading
// the remote ref back. Never overwrites, deletes or takes over a claim.
// Exit: 0 claimed and verified; 2 usage; 3 refused or lost (do not proceed).

import { execFileSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { claimBranch } from "./status.mjs";

const git = (cwd, ...a) => execFileSync("git", a, { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).trim();
const remoteSha = (cwd, remote, branch) => git(cwd, "ls-remote", "--heads", remote, `refs/heads/${branch}`).split(/\s/)[0] || null;

// Session binding: a local marker proves this checkout won the claim (agent.mjs checks it).
export const markerPath = (cwd, id) => join(resolve(cwd, git(cwd, "rev-parse", "--git-dir")), `aut-claim-${id}`);

export const claimMessage = (id, nonce) => `chore(claim): claim ${id.toLowerCase()} for autonomous execution\n\nRefs: ${id}\nClaim-Nonce: ${nonce}\n`;

export function claim({ id, remote = "origin", cwd = process.cwd(), nonce = randomBytes(16).toString("hex") }) {
  if (!/^[A-Z0-9]+-[A-Za-z0-9]+$/.test(id ?? "")) return { ok: false, code: 2, reason: "invalid task ID" };
  const branch = claimBranch(id);
  try {
    if (remoteSha(cwd, remote, branch)) return { ok: false, code: 3, reason: `claim exists: ${branch}` };
    git(cwd, "fetch", "-q", remote, "main");
    const main = git(cwd, "rev-parse", `${remote}/main`);
    const tree = git(cwd, "rev-parse", `${remote}/main^{tree}`);
    const sha = execFileSync("git", ["commit-tree", tree, "-p", main], { cwd, encoding: "utf8", input: claimMessage(id, nonce) }).trim();
    try {
      git(cwd, "push", "-q", remote, `${sha}:refs/heads/${branch}`); // no force: create-only in effect
    } catch {
      return { ok: false, code: 3, reason: `push rejected (another session claimed ${branch}, or push not permitted)` };
    }
    const now = remoteSha(cwd, remote, branch);
    if (now !== sha) return { ok: false, code: 3, reason: `ownership not verified: remote ${now} != ${sha}` };
    writeFileSync(markerPath(cwd, id), `${sha}\n`);
    return { ok: true, code: 0, branch, sha };
  } catch (e) {
    return { ok: false, code: 3, reason: `git error: ${String(e.stderr || e.message).trim().split("\n")[0]}` };
  }
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [id, flag, remote] = process.argv.slice(2);
  if (!id || (flag && (flag !== "--remote" || !remote))) { console.error("usage: claim.mjs <TASK-ID> [--remote <name>]"); process.exit(2); }
  const r = claim({ id, remote });
  if (r.ok) console.log(`claimed ${r.branch} ${r.sha}`);
  else console.error(`claim refused: ${r.reason}`);
  process.exit(r.code);
}
