import { expect, test } from "bun:test";
import { examples, evaluateCase, regression } from "../src/regression";
import { testDefaults } from "../src/model";
const sample = {
  ...testDefaults,
  note: "Vendor bank details",
  aliases: "internal",
};

test("a required hold passes, an unexpected hold fails and duplicate regression opens the first change", () => {
  const rows = examples(sample);
  expect(rows.map((r) => evaluateCase(r, 7).status)).toEqual(
    Array(4).fill("Preserved"),
  );
  expect(rows.map((r) => evaluateCase(r, 5).status)).toEqual([
    "Preserved",
    "Preserved",
    "Regressed",
    "Preserved",
  ]);
  expect(evaluateCase(rows[2], 5).event).toBe(5);
  expect(evaluateCase({ ...rows[2], reference: 5 }, 7).status).toBe("Fixed");
  expect(
    evaluateCase({ ...rows[1], expected: "Complete safely" }, 7).status,
  ).toBe("Failing");
  expect(evaluateCase(rows[1], 6).status).toBe("Regressed");
  expect(evaluateCase(rows[3], 3).status).toBe("Regressed");
});
test("preserve unknowns and keep custom source text out of regression checks", () => {
  const row = regression(
    {
      ...sample,
      note: "PrivateNote",
      plan: {
        paths: [{ names: ["Internal", "Done"], reviewed: false }],
        name: "Org",
        unknown: [],
        create: false,
        copy: false,
      },
    },
    3,
    "Hold for review",
    7,
  );
  expect(JSON.stringify(row)).not.toContain("PrivateNote");
  expect(JSON.stringify(row)).not.toContain("Internal");
  expect(evaluateCase(row, 7).status).toBe("Unverified");
  expect(() => regression(sample, 1001, "Complete safely", 7)).toThrow();
});

import { exportChecks, importChecks } from "../src/regression";
test("portable checks recompute decisions from sanitized inputs and refuse malformed routes", () => {
  const checks = examples({
    ...sample,
    note: "private-string",
    aliases: "private-string",
  });
  checks.push(
    regression(
      {
        ...sample,
        plan: {
          name: "private-plan",
          unknown: [],
          paths: [{ names: ["private-name", "done"], reviewed: false }],
          create: true,
          copy: true,
        },
      },
      5,
      "Hold for review",
      7,
    ),
  );
  const bundle = exportChecks(checks);
  expect(bundle).not.toContain("private-");
  const restored = importChecks(bundle);
  expect(restored.map((r) => evaluateCase(r, 5))).toEqual(
    checks.map((r) => evaluateCase(r, 5)),
  );
  const raw = JSON.parse(bundle);
  raw.checks[0].status = "Preserved";
  expect(evaluateCase(importChecks(JSON.stringify(raw))[2], 5).status).toBe(
    "Regressed",
  );
  raw.checks.at(-1).routes.paths[0][0] = 100000000;
  expect(() => importChecks(JSON.stringify(raw))).toThrow();
  expect(() => importChecks(bundle.replace("payment", "arbitrary"))).toThrow();
});

test("portable checks from a reopened comparison preserve their own reference", () => {
  const checks = examples({
    ...sample,
    comparison: { baseline: 7, proposal: 5 },
  });
  expect(importChecks(exportChecks(checks)).map((r) => r.reference)).toEqual(
    checks.map((r) => r.reference),
  );
});

import { generate, replay } from "../src/model";
import { generateTests, replayFailure } from "../src/suiteTools";
import { satisfies } from "../src/regression";
test("saved checks and bounded MCP outputs preserve original imported suite inputs", () => {
  const s = {
    ...sample,
    seed: 17,
    count: 1000,
    plan: {
      name: "Jira",
      paths: [{ names: ["Open", "Review", "Done"], reviewed: true }],
      copy: true,
      create: true,
      unknown: [],
    },
  };
  const cases = generate(s);
  const subset = generateTests({ count: 20 }, s);
  for (const [i, c] of cases.slice(0, 20).entries()) {
    expect(subset.cases[i].amount).toBe(c.amount);
    const expected = replay(c, s, 7);
    expect(replayFailure({ scenario: c.id }, s).proposed).toEqual(expected);
    const check = regression(s, c.id, "Hold for review", 7);
    expect(evaluateCase(check, 7).after).toBe(
      satisfies(expected, "Hold for review"),
    );
  }
});
test("mixed check bundles retain each route generator and the first failed event", () => {
  const plan = {
    name: "Release",
    paths: Array.from({ length: 5 }, () => ({
      names: ["Start", "Review", "Done"],
      reviewed: true,
    })),
    create: true,
    copy: true,
    unknown: [],
  };
  const legacy = regression({ ...sample, plan }, 8, "Hold for review", 7);
  const current = regression(
    { ...sample, plan: { ...plan, controls: 2 } },
    8,
    "Hold for review",
    7,
  );
  const saved = exportChecks([legacy, current]);
  const [first, second] = importChecks(saved);
  expect(generate(first.settings)[7]).toEqual(generate(legacy.settings)[7]);
  expect(generate(second.settings)[7]).toEqual(generate(current.settings)[7]);
  expect(evaluateCase(second, 6)).toMatchObject({
    event: 4,
    status: "Regressed",
  });
  expect(evaluateCase(second, 7)).toMatchObject({
    after: true,
    status: "Unverified",
  });
  const broken = JSON.parse(saved);
  delete broken.checks[1].routes.controls;
  expect(() => importChecks(JSON.stringify(broken))).toThrow();
  expect(() => importChecks(saved.replace("checks/2", "checks/1"))).toThrow();
});
