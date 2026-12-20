import { test, expect } from "bun:test";
import { inspect } from "../src/model";
import { paths, automation } from "../src/import";
import { assess } from "../src/evidence";
test("graph exploration terminates on cycles and distinguishes bypasses", () => {
  const w = {
    name: "review",
    nodes: ["a", "review", "done", "unused"].map((id) => ({
      id,
      name: id,
      done: id === "done",
    })),
    edges: [
      ["start", "a"],
      ["a", "review"],
      ["review", "a"],
      ["*", "done"],
    ].map(([from, to]) => ({ from, to, name: "go" })),
  };
  expect(paths(w, "review").map((p) => p.names)).toEqual([
    ["a", "done"],
    ["a", "review", "done"],
  ]);
  expect(inspect(w).join(" ")).toContain("cycle");
  expect(inspect(w).join(" ")).toContain("unused");
});
test("disabled rules ignored and unsupported behavior reported", () => {
  const rules = automation({
    rules: [
      { state: "DISABLED", components: [{ type: "jira.issue.create" }] },
      {
        name: "Copy",
        components: [
          { type: "jira.issue.comment", value: "{{issue.description}}" },
          { type: "unknown" },
        ],
      },
    ],
  });
  expect(rules.copy).toBe(true);
  expect(rules.create).toBe(false);
  expect(rules.unknown).toContain("unknown");
  expect(() => automation({ rules: [] })).toThrow();
});
test("ContextVault reads rich text and measures fictional classification controls", () => {
  const fixtures: [string, boolean][] = [
    ["Adjust fees using a margin curve", true],
    ["The spread curve is private", true],
    ["Orchid", false],
    ["Confidential skunkworks", true],
    ["Payment for office chairs", false],
    ["Vendor fee received", false],
    ["Pricing review meeting", false],
    ["Thank you for your help", false],
  ];
  for (const [text, expected] of fixtures)
    expect(
      assess(
        {
          summary: "Vendor",
          labels: [],
          description: { content: [{ content: [{ text }] }] },
        },
        "skunkworks",
      ).restricted,
    ).toBe(expected);
});
import { matchTransition } from "../src/model";
test("configured completion matches specific and global alternatives by Jira ID", () => {
  const nodes = [
    { id: "a", statusId: "44", name: "To Do", done: false },
    { id: "b", statusId: "77", name: "Done", done: true },
  ];
  const edges = ["start", "a", "x", "*"].map((from) => ({
    from,
    to: "b",
    name: "Close",
  }));
  const w = { nodes, edges, name: "Delivery" };
  expect(matchTransition(w, ["44", "77"])).toEqual([edges[1], edges[3]]);
  expect(matchTransition(w, ["44", "99"])).toBeNull();
  expect(
    matchTransition({ ...w, nodes: [...nodes, nodes[0]] }, ["44", "77"]),
  ).toBeNull();
  expect(matchTransition({ ...w, edges: [] }, ["44", "77"])).toEqual([]);
});

import { requireFinalReview } from "../src/model";
test("candidate restricts global Done entry without inventing review edges", () => {
  const w = {
    name: "Flow",
    nodes: ["open", "review", "done"].map((id) => ({
      id,
      name: id,
      done: id === "done",
    })),
    edges: [
      { name: "start", from: "start", to: "open" },
      { name: "review", from: "open", to: "review" },
      { name: "finish", from: "*", to: "done" },
    ],
  };
  const next = requireFinalReview(w, "review");
  expect(paths(w, "review").length).toBe(2);
  expect(paths(next, "review")).toEqual([
    { reviewed: true, names: ["open", "review", "done"] },
  ]);
  expect(
    paths(
      requireFinalReview(
        { ...w, edges: w.edges.filter((e) => e.to !== "review") },
        "review",
      ),
      "review",
    ),
  ).toEqual([]);
});
