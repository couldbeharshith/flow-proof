import { test, expect } from "bun:test";
import { compareStages, backtest, journey } from "../src/backtest";
const stages = ["Open", "Review", "Done", "Missing first"].map((name, i) => ({
  id: String(i),
  name,
  done: i >= 2,
}));
const change = (from: string, to: string) => ({
  items: [{ fieldId: "status", from, to }],
});
const page = (...values: ReturnType<typeof change>[]) => ({
  values,
  startAt: 0,
  total: values.length,
  isLast: true,
});
test("reopened requests require a fresh stage visit and retain the audit path", () => {
  const rows = [
    journey(
      "PAY-1",
      "3",
      page(change("0", "1"), change("1", "2"), change("2", "3")),
      stages,
    ),
    journey(
      "PAY-2",
      "2",
      page(change("1", "2"), change("2", "0"), change("0", "2")),
      stages,
    ),
  ];
  const snapshot = { rows, stages };
  expect(backtest(snapshot, "1").map((x) => [x.start, x.outcome])).toEqual([
    [0, "Stage visited"],
    [2, "Stage missing"],
  ]);
  expect(backtest(snapshot, "0").map((x) => x.outcome)).toEqual([
    "Stage visited",
    "Stage visited",
  ]);
  expect(rows[1].path).toEqual(["1", "2", "0", "2"]);
  expect(() => backtest(snapshot, "2")).toThrow();
});
test("unknown, truncated, discontinuous and stale status histories cannot verify a gate", () => {
  const rows = [
    page(),
    page(change("1", "3")),
    page(change("0", "1"), change("0", "2")),
    page(change("7", "2")),
    { ...page(change("1", "2")), isLast: false },
    { ...page(change("1", "2")), startAt: 1 },
    page(change("3", "2")),
  ].map((p) => journey("PAY-3", "2", p, stages));
  expect(
    backtest({ rows, stages }, "1").every((r) => r.outcome === "Unverified"),
  ).toBe(true);
});
test("the same sample distinguishes unavailable stages, gaps and both directions of change", () => {
  const rows = [[0, 2], [1, 2], [0, 1, 2], [0, 2], []].map((path, i) => ({
    key: "T-" + i,
    path: path.map(String),
    available: i === 3 ? ["0", "2"] : ["0", "1", "2"],
  }));
  expect(compareStages({ stages, rows }, "0", "1")).toEqual([
    "Missing second",
    "Missing first",
    "Visited both",
    "Unavailable",
    "Unverified",
  ]);
  expect(compareStages({ stages, rows }, "1", "0")).toEqual([
    "Missing first",
    "Missing second",
    "Visited both",
    "Unavailable",
    "Unverified",
  ]);
});

import { gateCase, validateCase, gateAt } from "../src/gates";
test("historical regression retains the latest cycle, replays and drops identifiers", () => {
  const sample = {
    stages,
    rows: [
      {
        key: "SECRET-45",
        path: ["0", "2", "1", "1", "2", "3"],
        available: ["0", "1", "2", "3"],
      },
    ],
  };
  const { data } = gateCase(sample, 0, "1", "0");
  expect(data).toEqual({
    format: "FlowProof/gates/1",
    gates: [1, 4],
    path: [1, 1, 2, 3],
    completion: 2,
  });
  expect(gateAt(data, 0)).toEqual(["Visited", "Waiting"]);
  expect(gateAt(data, 2)).toEqual(["Completed", "Held"]);
  expect(gateAt(data, 3)).toEqual(["Completed", "Held"]);
  const reopened = validateCase(
    JSON.parse(
      JSON.stringify({ ...data, issue: "SECRET-45", actor: "internal" }),
    ),
  );
  expect(reopened).toEqual(data);
  expect(gateAt(reopened, 2)).toEqual(gateAt(data, 2));
  expect(() => validateCase({ ...data, gates: [1, 2] })).toThrow();
  expect(() => validateCase({ ...data, completion: 1 })).toThrow();
  expect(() => validateCase({ ...data, path: [1, 8, 2] })).toThrow();
  expect(() =>
    gateCase(
      { ...sample, rows: [{ ...sample.rows[0], available: ["1", "2", "3"] }] },
      0,
      "1",
      "0",
    ),
  ).toThrow();
  expect(() =>
    gateCase(
      { ...sample, rows: [{ ...sample.rows[0], gap: "Incomplete history" }] },
      0,
      "1",
      "0",
    ),
  ).toThrow();
});
import { completionEdges } from "../src/backtest";
test("final transitions separate shared reviewed routes and skip incomparable histories", () => {
  const stages = ["a", "b", "c", "d"].map((id) => ({
    id,
    name: id,
    done: id === "d",
  }));
  const rows = ["acdd", "abcd", "cd", "acd"].map((p, i) => ({
    key: "T-" + i,
    path: p.split(""),
    available: i === 3 ? ["c", "d"] : undefined,
  }));
  expect(completionEdges({ stages, rows }, "a", "b")).toEqual([
    { ids: ["c", "d"], total: 3, missing: 2, index: 2, control: 1 },
  ]);
});

import { rehearse } from "../src/rehearsal";
test("final transition rehearsal uses Jira status IDs, reopenings and unknown mappings", () => {
  const workflow = {
    name: "test",
    nodes: stages.map((s) => ({ ...s, id: "ref" + s.id, statusId: s.id })),
    edges: [{ from: "*", to: "ref2", name: "close" }],
  };
  const rows = [
    ["0", "2", "1", "2", "3"],
    ["1", "0", "2"],
    ["0", "3"],
    ["unknown", "2"],
    [],
  ].map((path, i) => ({ key: "A-" + i, path }));
  expect(
    rehearse({ stages, rows }, workflow, "ref1").map((v) => v.outcome),
  ).toEqual([
    "Retained",
    "Would block",
    "Unverified",
    "Unverified",
    "Unverified",
  ]);
});
