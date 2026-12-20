import { test, expect } from "bun:test";
import { watch, recheck } from "../src/watch";
import { testDefaults, type Workflow } from "../src/model";
const origin = { id: "vendor", revision: "one" };
const source = { ...origin, review: "2" };
const w: Workflow = {
  name: "Confidential",
  origin,
  nodes: ["Intake", "Review", "Shipped"].map((name, i) => ({
    id: String(i + 1),
    statusId: String(i + 1),
    name,
    done: i === 2,
  })),
  edges: [
    { from: "start", to: "1", name: "Submit" },
    { from: "1", to: "2", name: "Review" },
    { from: "2", to: "3", name: "Ship" },
  ],
};
const contract = watch(w, source, {
  ...testDefaults,
  note: "proprietary",
  plan: { name: w.name, paths: [], create: false, copy: false, unknown: [] },
});
test("watch finds a new route even when the modeled guard prevents all releases", () => {
  expect(JSON.stringify(contract)).not.toMatch(
    /Confidential|Intake|Shipped|proprietary/,
  );
  expect(recheck(contract, w).changed).toBe(false);
  const result = recheck(contract, {
    ...w,
    edges: [...w.edges, { from: "1", to: "3", name: "Fast track" }],
  });
  expect(result.bypass).toBe(1);
  expect(result.transitions).toEqual([
    { name: "Fast track", from: "Intake", to: "Shipped" },
  ]);
  expect(result.failed).toBe(0);
  expect(result.blocked).toBe(true);
  expect(result.route).toEqual(["Intake", "Shipped"]);
  expect(result.caseId).toBe(1);
});
test("lost paths and missing requirements never clear a release", () => {
  expect(
    recheck(contract, {
      ...w,
      edges: [w.edges[0], { from: "1", to: "3", name: "Skip" }],
    }).lost,
  ).toBe(1);
  expect(() =>
    recheck(contract, { ...w, nodes: w.nodes.filter((n) => n.id !== "2") }),
  ).toThrow();
  expect(() =>
    watch(w, { ...source, revision: "older" }, contract.settings),
  ).toThrow();
  expect(() =>
    recheck(contract, { ...w, origin: { ...origin, id: "other" } }),
  ).toThrow();
});

test("a fifth bypass is detected and reordering cannot fabricate a lost route", () => {
  const nodes = Array.from({ length: 6 }, (_, i) => ({
    id: "q" + i,
    statusId: "q" + i,
    name: "Q" + i,
    done: false,
  }));
  const edges = nodes.flatMap((n) => [
    { from: "1", to: n.id, name: "Open" },
    { from: n.id, to: "2", name: "Review" },
    { from: n.id, to: "3", name: "Bypass" },
  ]);
  const many = {
    ...w,
    nodes: [...w.nodes, ...nodes],
    edges: [...w.edges, ...edges.slice(0, -1)],
  };
  const ref = watch(many, source, contract.settings);
  const shuffled = recheck(ref, { ...many, edges: [...many.edges].reverse() });
  expect(shuffled.lost).toBe(0);
  expect(shuffled.partial).toBe(true);
  expect(shuffled.bypass).toBe(0);
  const change = recheck(ref, {
    ...many,
    edges: [...many.edges, edges.at(-1)!],
  });
  expect(change.bypass).toBe(1);
  expect(change.blocked).toBe(true);
  expect(change.route).toEqual(["Intake", "Q5", "Shipped"]);
  expect(change.caseId).toBeTruthy();
});
test("parallel transitions do not introduce new status paths", () => {
  const r = recheck(contract, {
    ...w,
    edges: [...w.edges, { ...w.edges[2], transitionId: "222" }],
  });
  expect(r.bypass).toBe(0);
  expect(r.lost).toBe(0);
  expect(r.addedEdges).toBe(1);
});
