import { test, expect } from "bun:test";
import * as tools from "../src/tools";
test("read-only tools agree on a witness, guard removal and late forks", () => {
  expect(tools.generateTests({}).cases[5].violations).toEqual([
    "Duplicate tickets",
  ]);
  expect(tools.comparePolicies({ baseline: 7, proposal: 5 }).newFailures).toBe(
    413,
  );
  expect(tools.comparePolicies({ baseline: 3, proposal: 1 }).newFailures).toBe(
    413,
  );
  expect(tools.replayFailure({}).firstDifference).toBe(5);
  expect(tools.replayFailure({ fork: 6 }).firstDifference).toBeNull();
  expect(tools.simulateConcurrency({ burst: 2 }).duplicateSchedules).toBe(4);
  expect(tools.suggestFix({}).removalCost.every((x) => x.failures > 0)).toBe(
    true,
  );
  expect(
    JSON.stringify(
      tools.checkExposure({ example: "confidential company name" }),
    ),
  ).not.toContain("company name");
  expect(() => tools.replayFailure({ fork: 20 })).toThrow();
  const candidate = tools.replayFailure({
    profile: "deploy",
    scenario: 1,
    baseline: 3,
    proposal: 1,
  });
  expect(candidate.original[0].actor).toBe("Change author");
  expect(tools.generateTests({ profile: "incident" }).cases[0].amount).toBe(1);
  expect(() => tools.generateTests({ profile: "arbitrary" })).toThrow();
  expect(
    tools.replayFailure({ scenario: 6, baseline: 7, proposal: 5, fork: 6 })
      .firstDifference,
  ).toBeNull();
});
