import { expect, test } from "bun:test";
import { examples, evaluateCase, regression } from "../src/regression";
import { sample } from "../src/model";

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
