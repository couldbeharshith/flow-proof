import { test, expect } from "bun:test";
import { comparePaths } from "../src/comparePaths";
import { testDefaults } from "../src/model";

test("path comparison freezes the first cohort and ignores reported results", () => {
  const evidence = (reviewed: boolean, seed: number) =>
    JSON.stringify({
      format: "FlowProof/1",
      settings: {
        ...testDefaults,
        seed,
        count: 5,
        plan: {
          controls: 2,
          paths: [{ names: ["Begin", "End"], reviewed }],
        },
      },
      after: 900,
    });
  const before = evidence(false, 20),
    after = evidence(true, 30);
  const result = comparePaths(before, after);
  expect(result.seed).toBe(20);
  expect(result.baseline.bypasses).toBe(5);
  expect(result.repaired.bypasses).toBe(4);
  expect(result.resolved).toBe(1);
  expect(result.introduced).toBe(0);
  expect(result.withIndependentReview.bypasses).toBe(0);
  expect(comparePaths(after, before).introduced).toBe(1);
  expect(() => comparePaths(before, "{}")).toThrow();
  expect(() =>
    comparePaths(
      before,
      after.replace('"reviewed":true', '"reviewed":"false"'),
    ),
  ).toThrow();
});
import {
  edit,
  changes,
  merge,
  ancestor,
  copyPayload,
  hash,
  type Raw,
  type Commit,
} from "../src/versions";
const sample: Raw = {
  statuses: ["Backlog", "Review", "Done"].map((name, i) => ({
    name,
    id: String(i),
    statusReference: String(i),
    scope: { type: "GLOBAL" },
    statusCategory: i === 2 ? "DONE" : "NEW",
  })),
  workflows: [
    {
      name: "test",
      id: "100",
      scope: { type: "GLOBAL" },
      statuses: [0, 1, 2].map((i) => ({ statusReference: String(i) })),
      transitions: [
        {
          name: "Start",
          type: "INITIAL",
          links: [],
          id: "1",
          toStatusReference: "0",
        },
        ...["Review", "Ship"].map((name, i) => ({
          name,
          type: "DIRECTED",
          id: String(11 + i * 10),
          links: [{ fromStatusReference: String(i) }],
          toStatusReference: String(i + 1),
        })),
      ],
    },
  ],
};
const change = (id: string, name: string) =>
  edit(sample, { id, name, from: "0", to: "1" });
test("merge independent edits and resolve competing changes explicitly", () => {
  const a = change("11", "Review first"),
    b = edit(sample, { id: "21", from: "1", to: "2", name: "Deploy" });
  expect(changes(sample, merge(sample, a, b).data)).toHaveLength(2);
  const c = change("11", "Review later");
  expect(merge(sample, a, c).conflicts).toEqual(["Transition 11"]);
  expect(hash(merge(sample, a, c, { "Transition 11": "branch" }).data)).toEqual(
    hash(c),
  );
  expect(hash(merge(sample, a, c, { "Transition 11": "main" }).data)).toEqual(
    hash(a),
  );
  expect(
    ancestor(
      [[], [1], [1], [2, 3], [3]].map((parents) => ({ parents })) as Commit[],
      4,
      5,
    ),
  ).toBe(3);
});
test("capture topology changes without changing the source or copying its identity", () => {
  const branch = edit(sample, { name: "Fast", from: "0", to: "2" });
  expect(changes(sample, branch)[0].after).toBe("Backlog → Done");
  expect(changes(branch, sample)[0].kind).toBe("Removed");
  expect(copyPayload(branch, "restored").workflows[0].id).toBeUndefined();
  expect(sample.workflows[0].transitions.length).toBe(3);
  expect(() => edit(sample, { name: "Bad", from: "0", to: "99" })).toThrow();
  branch.workflows[0].transitions[0].triggers = [{}];
  expect(() => copyPayload(branch, "bad")).toThrow();
});
