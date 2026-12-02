import { test } from "node:test";
import assert from "node:assert/strict";
import { analyze, render } from "./status.mjs";

const it = (track, n, status, extra = {}) => ({ track, "task ID": `${track[0]}${n}`, title: `${track[0]}${n} — t${n}`, order: n, status, milestone: { title: "M1" }, ...extra });

test("next is lowest-Order item not Done", () => {
  const a = analyze([it("Product", 3, "Todo"), it("Product", 1, "Done"), it("Product", 2, "Todo")]);
  assert.equal(a.tracks.Product.next["task ID"], "P2");
  assert.equal(a.tracks.Product.done, 1);
});

test("In Progress task is reported as next and active", () => {
  const a = analyze([it("Product", 1, "Done"), it("Product", 2, "In Progress"), it("Product", 3, "Todo")]);
  assert.equal(a.tracks.Product.next["task ID"], "P2");
  assert.deepEqual(a.tracks.Product.active, ["P2"]);
});

test("backlog is never eligible and excluded from progress", () => {
  const a = analyze([it("Backlog", 1, "Todo"), it("Product", 1, "Done")]);
  assert.equal(a.tracks.Product.next, null);
  assert.equal(a.backlog, 1);
  assert.match(render(a, { nextOnly: true, track: "Product" }), /track complete/);
});

test("completed track yields no next", () => {
  const a = analyze([it("Automation", 1, "Done")]);
  assert.equal(a.tracks.Automation.next, null);
  assert.deepEqual(a.problems, []);
});

test("duplicate Order, unknown status, missing Order block selection", () => {
  assert.equal(analyze([it("Product", 1, "Todo"), it("Product", 1, "Todo")]).tracks.Product.next, null);
  assert.equal(analyze([it("Product", 1, "Blocked")]).tracks.Product.next, null);
  assert.equal(analyze([it("Product", undefined, "Todo")]).tracks.Product.next, null);
  assert.match(render(analyze([it("Product", 1, "Blocked")]), { nextOnly: true, track: "Product" }), /blocked[\s\S]*PROBLEMS/);
});

test("two active tasks across tracks is a problem", () => {
  const a = analyze([it("Product", 1, "In Progress"), it("Automation", 1, "In Progress")]);
  assert.match(a.problems.join(), /multiple active/);
});

test("empty project", () => {
  const a = analyze([]);
  assert.equal(a.tracks.Product.next, null);
  assert.equal(a.tracks.Product.total, 0);
});

test("executable: active task wins, else automation, else product", () => {
  const P = [it("Product", 1, "Todo")];
  assert.equal(analyze([...P, it("Automation", 1, "Todo")]).executable["task ID"], "A1");
  assert.equal(analyze([...P, it("Automation", 1, "Done")]).executable["task ID"], "P1");
  assert.equal(analyze([it("Product", 1, "In Progress"), it("Automation", 1, "Todo")]).executable["task ID"], "P1");
  assert.equal(analyze([it("Backlog", 1, "Todo")]).executable, null);
});

test("executable is blocked by problems and never a Done task", () => {
  assert.equal(analyze([it("Product", 1, "Blocked")]).executable, null);
  assert.equal(analyze([it("Product", 1, "In Progress"), it("Automation", 1, "In Progress")]).executable, null);
  assert.equal(analyze([it("Product", 1, "Done")]).executable, null);
});

test("overall render shows executable and next Product", () => {
  const out = render(analyze([it("Product", 1, "Todo"), it("Automation", 1, "In Progress")]), { nextOnly: true, track: "overall" });
  assert.match(out, /executable: A1[\s\S]*next Product: P1/);
});

test("label strips IDs with a lowercase suffix and Order 7.5 sorts between 7 and 8", () => {
  const a = (id, order, status) => ({ track: "Automation", "task ID": id, title: `${id} — Name`, order, status });
  const r = analyze([a("AUT-07", 7, "Done"), a("AUT-08", 8, "Todo"), a("AUT-07a", 7.5, "Todo")]);
  assert.equal(r.tracks.Automation.next["task ID"], "AUT-07a");
  const out = render(r, { nextOnly: true, track: "Automation" });
  assert.match(out, /next Automation: AUT-07a — Name \[Todo\]/);
});

// ---- AUT-12: remote eligible selection (pure, no network) ----
import { selectEligible, parseDependencies, latestLabelActor, taskIdOf, claimBranch, MAX_PER_RUN, MAX_OUTSTANDING } from "./status.mjs";

const M = "StefanNieuwenhuis";
const iss = (number, id, labels = ["status:ready"], o = {}) => ({ number, title: `[${id}] t`, state: "open", labels: labels.map((name) => ({ name })), body: "Depends on: none", ...o });
const sel = (issues, o = {}) => selectEligible({ issues, branches: [], pulls: [], readyBy: Object.fromEntries(issues.map((i) => [i.number, M])), ...o });
const ids = (r) => r.eligible.map((e) => e.id);

test("eligible: ready, maintainer-applied, explicit no-deps task; branch is deterministic", () => {
  const r = sel([iss(1, "W02-T05")]);
  assert.deepEqual(r.eligible, [{ id: "W02-T05", number: 1, branch: "claude/w02-t05" }]);
  assert.equal(taskIdOf("[AUT-07a] x"), "AUT-07a");
  assert.equal(claimBranch("AUT-07a"), "claude/aut-07a");
});

test("excludes blocked, claimed, closed, backlog, unlabeled and non-maintainer-ready tasks", () => {
  const issues = [
    iss(1, "A-1", ["status:ready", "status:blocked"]), iss(2, "A-2", ["status:ready", "agent:claimed"]),
    iss(3, "A-3", ["status:ready"], { state: "closed", state_reason: "completed" }), iss(4, "A-4", ["status:ready", "track:backlog"]),
    iss(5, "A-5", []), iss(6, "A-6"),
  ];
  const r = selectEligible({ issues, branches: [], pulls: [], readyBy: { 1: M, 2: M, 4: M, 6: "someone-else" } });
  assert.deepEqual(ids(r), []);
  assert.match(r.skipped.join("\n"), /A-6.*not applied by maintainer/);
  assert.equal(r.skipped.length, 4);
});

test("label removed or re-applied by others is not maintainer authorization", () => {
  const ev = (event, login) => ({ event, label: { name: "status:ready" }, actor: { login } });
  assert.equal(latestLabelActor([ev("labeled", M)], "status:ready"), M);
  assert.equal(latestLabelActor([ev("labeled", M), ev("unlabeled", M)], "status:ready"), null);
  assert.equal(latestLabelActor([ev("labeled", M), ev("unlabeled", M), ev("labeled", "bot")], "status:ready"), "bot");
  assert.equal(latestLabelActor([{ event: "labeled", label: { name: "x" }, actor: { login: M } }], "status:ready"), null);
});

test("dependencies must be explicit and satisfied", () => {
  assert.equal(parseDependencies("no declaration"), null);
  assert.deepEqual(parseDependencies("Depends on: none"), []);
  assert.deepEqual(parseDependencies("- Depends on: W02-T04, AUT-07a"), ["W02-T04", "AUT-07a"]);
  assert.equal(parseDependencies("Depends on: the header, maybe"), null);
  const done = iss(10, "W02-T04", [], { state: "closed", state_reason: "completed" });
  const dep = (body, extra = []) => ids(sel([iss(1, "W02-T05", ["status:ready"], { body }), done, ...extra]));
  assert.deepEqual(dep("Depends on: W02-T04"), ["W02-T05"]);
  assert.deepEqual(dep("Depends on: W02-T09"), []); // unknown dependency
  assert.deepEqual(dep("Depends on: W02-T04, W02-T06", [iss(11, "W02-T06", [])]), []); // open dependency
  assert.deepEqual(dep("Depends on: W02-T04", []), ["W02-T05"]);
  assert.deepEqual(ids(sel([iss(1, "A-1", ["status:ready"], { body: "nothing" })])), []);
  assert.deepEqual(ids(sel([iss(1, "A-1", ["status:ready"], { body: "Depends on: A-2" }), iss(2, "A-2", [], { state: "closed", state_reason: "not_planned" })])), []);
});

test("existing branch or open PR excludes the task (no duplicate branches or PRs)", () => {
  const issues = [iss(1, "W02-T05"), iss(2, "W02-T06"), iss(3, "W02-T07"), iss(4, "W02-T08")];
  const readyBy = { 1: M, 2: M, 3: M, 4: M };
  const r = selectEligible({
    issues, readyBy,
    branches: [{ name: "feat/w02-t05-routes" }, { name: "main" }],
    pulls: [{ number: 9, head: { ref: "feat/other" }, body: "Closes #2" }, { number: 10, head: { ref: "chore/w02-t07" }, body: "" }],
  });
  assert.deepEqual(ids(r), ["W02-T08"]);
  assert.match(r.skipped.join("\n"), /branch exists[\s\S]*open PR #9[\s\S]*open PR #10/);
  // token boundaries: aut-07 must not match aut-07a
  assert.deepEqual(ids(selectEligible({ issues: [iss(1, "AUT-07")], readyBy: { 1: M }, branches: [{ name: "claude/aut-07a" }], pulls: [] })), ["AUT-07"]);
});

test("duplicate task IDs fail closed", () => {
  const r = sel([iss(1, "A-1"), iss(2, "A-1")]);
  assert.deepEqual(ids(r), []);
  assert.match(r.problems.join(), /duplicate task ID A-1/);
});

test("taskIdOf accepts bracketed and 'ID — title' formats, incl. fractional automation IDs", () => {
  assert.equal(taskIdOf("W03-T01 — Define TypeScript journey schema"), "W03-T01");
  assert.equal(taskIdOf("[W03-T01] Define schema"), "W03-T01");
  assert.equal(taskIdOf("AUT-09a — Implement review skill"), "AUT-09a");
  assert.equal(taskIdOf("[AUT-09b] Token-free review"), "AUT-09b");
  assert.equal(taskIdOf("BL-052 — What are the limits of knowledge?"), "BL-052");
});

test("taskIdOf rejects malformed titles", () => {
  for (const t of ["", null, undefined, "W03-T01", "W03-T01 -- x", "W03-T01 - x", "W03-T01 —", "[W03-T01]", "[W03-T01]x", "[W03-T01 x", "w03-t01 — x", "Fix W03-T01 — x", " W03-T01 — x", "W03 — x", "[AUT-09 a] x"]) {
    assert.equal(taskIdOf(t), null, JSON.stringify(t));
  }
});

test("'ID — title' issues are selected and their dependencies resolve", () => {
  const dash = (number, id, labels, o = {}) => ({ ...iss(number, id, labels, o), title: `${id} — Name` });
  const done = dash(10, "W02-T04", [], { state: "closed", state_reason: "completed" });
  const r = sel([dash(1, "W03-T01", ["status:ready"], { body: "Depends on: none" }), dash(2, "W03-T02", ["status:ready"], { body: "Depends on: W03-T01" }), done]);
  assert.deepEqual(ids(r), ["W03-T01"]); // W03-T02 blocked by open dependency
  assert.deepEqual(ids(sel([dash(1, "W03-T05", ["status:ready"], { body: "Depends on: W02-T04" }), done])), ["W03-T05"]);
  assert.deepEqual(ids(sel([dash(1, "AUT-09a", ["status:ready"])])), ["AUT-09a"]);
});

test("duplicate task IDs fail closed across title formats", () => {
  const r = sel([iss(1, "A-1"), { ...iss(2, "A-1"), title: "A-1 — Name" }]);
  assert.deepEqual(ids(r), []);
  assert.match(r.problems.join(), /duplicate task ID A-1/);
});

test("ready issue with unrecognised title is reported, not silently dropped", () => {
  const r = sel([{ ...iss(1, "A-1"), title: "A-1 Name without separator" }, { ...iss(2, "A-2"), title: "Some unrelated ready issue" }, iss(3, "A-3")]);
  assert.deepEqual(ids(r), ["A-3"]);
  assert.match(r.skipped.join("\n"), /#1: status:ready but no recognisable task ID[\s\S]*#2: status:ready but no recognisable/);
});

test("limits: max two per run, five unique outstanding, one active session", () => {
  const ready = [1, 2, 3, 4].map((n) => iss(n, `A-${n}`));
  assert.equal(MAX_PER_RUN, 2);
  assert.equal(MAX_OUTSTANDING, 5);
  assert.deepEqual(ids(sel(ready)), ["A-1", "A-2"]); // ≤2 per run, issue order
  // A claim and its PR on one issue count once (label + branch + PR = 1 task).
  const oneTask = iss(20, "B-1", ["agent:claimed"]);
  const same = selectEligible({ issues: [...ready, oneTask], readyBy: { 1: M, 2: M, 3: M, 4: M }, branches: [{ name: "claude/b-1" }], pulls: [{ number: 5, head: { ref: "claude/b-1" }, body: "Closes #20" }] });
  assert.equal(same.outstanding, 1);
  assert.equal(same.slots, 2);
  // Four outstanding agent tasks with PRs leave one slot.
  const open4 = [21, 22, 23, 24].map((n) => iss(n, `C-${n}`, ["agent:claimed"]));
  const prs = open4.map((t) => ({ number: t.number, head: { ref: `claude/c-${t.number}` }, body: `Closes #${t.number}` }));
  const four = selectEligible({ issues: [...ready, ...open4], readyBy: { 1: M, 2: M, 3: M, 4: M }, branches: [], pulls: prs });
  assert.equal(four.outstanding, 4);
  assert.deepEqual(ids(four), ["A-1"]);
  // Five outstanding: none. Unresolvable claude/ PRs still count once each.
  const five = selectEligible({ issues: ready, readyBy: { 1: M, 2: M, 3: M, 4: M }, branches: [], pulls: [1, 2, 3, 4, 5].map((n) => ({ number: n, head: { ref: `claude/x${n}` }, body: "" })) });
  assert.equal(five.outstanding, 5);
  assert.deepEqual(ids(five), []);
  // Claimed with no PR = active (possibly interrupted) session: nothing selected, no takeover.
  const active = selectEligible({ issues: [...ready, iss(30, "D-1", ["agent:claimed"])], readyBy: { 1: M, 2: M, 3: M, 4: M }, branches: [], pulls: [] });
  assert.deepEqual(active.active, [30]);
  assert.deepEqual(ids(active), []);
  const bare = selectEligible({ issues: [...ready, iss(31, "D-2", [])], readyBy: { 1: M, 2: M, 3: M, 4: M }, branches: [{ name: "claude/d-2" }], pulls: [] });
  assert.deepEqual(bare.active, [31]); // claim branch alone (label missed) is still an active claim
  assert.deepEqual(ids(bare), []);
});
