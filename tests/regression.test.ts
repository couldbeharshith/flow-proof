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
