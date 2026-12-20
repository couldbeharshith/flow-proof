import { test, expect } from "bun:test";
import { profiles, type Profile } from "../src/profiles";
import { gate, report, minimize } from "../src/decision";
import { testDefaults, generate, replay, run, introduced } from "../src/model";
const sample = {
  ...testDefaults,
  note: "Vendor bank details",
  aliases: "internal",
};
import { snapshot } from "../src/evidence";
import { comparePolicies } from "../src/suiteTools";
import { concepts } from "../src/context";

for (const profile of Object.keys(profiles) as Profile[]) {
  const p = profiles[profile];
  const s = {
    ...sample,
    profile,
    reviewer: p.reviewer,
    limit: p.limit,
    aliases: p.aliases,
    note: p.note,
    audience: p.team,
    count: 50,
  };
  test(
    profile +
      " preserves evidence and enforces the reviewer across seeds and guard subsets",
    () => {
      for (let seed = 1; seed <= 15; seed++) {
        const input = { ...s, seed, burst: seed + 1 };
        const cases = generate(input);
        expect(run(input, 7, cases).failed).toBe(0);
        for (let mask = 0; mask < 8; mask++) {
          const base = run(input, mask, cases);
          expect(run(snapshot(input), mask).failures).toEqual(base.failures);
          const c = cases[seed],
            trace = replay(c, input, mask);
          const fork = seed % trace.length;
          expect(replay(c, input, 7 - mask, fork, mask).slice(0, fork)).toEqual(
            trace.slice(0, fork),
          );
        }
      }
      const c = {
        ...generate(s)[0],
        actor: p.author,
        amount: p.limit,
        late: false,
      };
      expect(replay(c, s, 1).at(-1)?.title).toBe("Held for review");
      const other = { ...c, actor: "Wrong role" };
      expect(replay(other, s, 1).at(-1)?.title).toBe("Held for review");
      expect(replay({ ...c, actor: p.reviewer }, s, 1).at(-1)?.title).not.toBe(
        "Held for review",
      );
    },
  );
}
test("minimum multiplicity, preserved side effects and fail-closed gate", () => {
  const c = { ...generate(sample)[0], deliveries: 100 };
  const result = minimize(sample, c, 0, 1);
  expect(result?.deliveries).toBe(2);
  expect(result?.steps.at(-1)?.fail).toBe(1);
  expect(minimize(sample, c, 2, 1)).toBeNull();
  expect(minimize(sample, c, 2, 1, 5, 0)?.deliveries).toBe(2);
  expect(gate(sample, 1).decision).toBe("Blocked");
  const s = {
    ...sample,
    plan: {
      name: "internal",
      paths: [{ names: ["private", "done"], reviewed: true }],
      unknown: ["secret"],
      create: true,
      copy: true,
    },
  };
  const r = report(s, { fork: 0, scenario: 1, mask: 7, baseline: 0, event: 4 });
  expect(r.decision).toBe("Unverified");
  expect(JSON.stringify(r)).not.toContain("internal");
  expect(JSON.stringify(r)).not.toContain("secret");
  expect(JSON.stringify(r)).not.toContain("private");
});
test("all guard comparison pairs agree across interfaces", () => {
  const outcomes = Array.from(
    { length: 8 },
    (_, mask) => run(testDefaults, mask).failures,
  );
  for (let baseline = 0; baseline < 8; baseline++)
    for (let proposal = 0; proposal < 8; proposal++) {
      const expected = outcomes[proposal].filter((now, j) =>
        introduced(outcomes[baseline][j], now),
      ).length;
      expect(comparePolicies({ baseline, proposal }).newFailures).toBe(
        expected,
      );
    }
});
test("balanced synthetic controls for concept rules", () => {
  const positives = [
    "Vendor IBAN",
    "New beneficiary bank details",
    "supplier swift code",
    "wire routing number",
    "pricing formula",
    "adjust fees",
    "commission above 30",
    "markup depends on volume",
    "unreleased product",
    "embargoed strategy",
    "pre-launch feature",
    "not yet announced rollout",
  ];
  const negatives = [
    "vendor received",
    "payment complete",
    "bank holiday",
    "formula one",
    "please review",
    "product launch",
    "fee receipt",
    "invoice above 30",
    "supplier list",
    "unreleased",
    "nothing to report",
    "review pricing",
  ];
  for (const note of positives)
    expect(concepts(note).length).toBeGreaterThan(0);
  for (const note of negatives) expect(concepts(note)).toEqual([]);
});

test("every imported route exercises review thresholds independently of route count", () => {
  for (const n of [3, 4, 12])
    for (const profile of Object.keys(profiles) as Profile[]) {
      const settings = {
        ...sample,
        profile,
        limit: profiles[profile].limit,
        reviewer: profiles[profile].reviewer,
        plan: {
          name: "workflow",
          unknown: [],
          create: true,
          copy: true,
          paths: Array.from({ length: n }, (_, i) => ({
            names: ["Open", "Closed"],
            reviewed: i !== 0,
          })),
        },
      };
      const cases = generate(settings),
        outcomes = run(settings, 0, cases);
      expect(outcomes.failures[0] & 1).toBe(1);
      expect(outcomes.controls).toBeGreaterThan(0);
      for (let i = 0; i < n; i++) {
        const route = cases.filter((_, j) => j % n === i);
        expect(route[0].amount).toBe(settings.limit);
        expect(route.some((c) => c.deliveries === settings.burst)).toBeTrue();
      }
    }
});
test("blank text is unverified across saved policy runs", () => {
  const safe = snapshot(testDefaults);
  expect(gate(safe, 0).decision).toBe("Unverified");
  expect(
    gate(snapshot({ ...testDefaults, note: "ordinary task" }), 0).decision,
  ).toBe("Simulation clear");
});
