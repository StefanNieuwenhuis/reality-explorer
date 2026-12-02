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
