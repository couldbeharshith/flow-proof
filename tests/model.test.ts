import { test, expect } from "bun:test";
import { generate, run, sample, replay, classify, inspect } from "../src/model";
import { paths, automation } from "../src/import";
import { compareSchedules } from "../src/race";
import { preview, concepts } from "../src/context";
test("indirect pricing, destination and safe replacement", () => {
  expect(
    concepts("We retain more for every transfer above the limit"),
  ).toContain("pricing mechanics");
  expect(concepts("The beneficiary changed their bank details")).toContain(
    "payment instructions",
  );
  expect(concepts("Unreleased product rollout")).toContain("unannounced plans");
  expect(preview("unknown secret", [], "Finance", "Vendor").text).not.toContain(
    "secret",
  );
  expect(preview("inside", ["private"], "Finance", "Finance").text).toBe(
    "inside",
  );
});

test("counts legal read-write interleavings and separates rule effects", () => {
  const two = compareSchedules(2);
  expect([two.total, two.duplicateSchedules]).toEqual([6, 4]);
  const five = compareSchedules(100);
  expect(five.total).toBe(113400);
  expect(five.enumeratedDeliveries).toBe(5);
  expect(five.suppressedWithClaim).toBe(99);
  const parsed = automation({
    rules: [
      { name: "A", components: [{ type: "jira.issue.create" }] },
      {
        name: "B",
        components: [
          { type: "jira.issue.comment", value: "{{issue.description}}" },
        ],
      },
    ],
  });
  expect(parsed.effects.map((x) => [x.create, x.copy])).toEqual([
    [true, false],
    [false, true],
  ]);
});
test("repeatable payment suite and all guard subsets", () => {
  const cases = generate(sample);
  expect(cases).toEqual(generate(sample));
  expect(run(sample, 0).findings.map((f) => f.count)).toEqual([516, 863, 492]);
  for (let mask = 0; mask < 8; mask++) {
    const result = run(sample, mask);
    expect(result.failed === 0).toBe(mask === 7);
    result.findings.forEach((f, i) =>
      expect(f.count === 0).toBe(Boolean(mask & (1 << i))),
    );
  }
});
test("late fork preserves earlier violations and reverse order chooses a different winner", () => {
  const c = {
    ...generate(sample)[0],
    deliveries: 100,
    reverse: true,
    actor: "Finance",
    late: false,
    external: true,
  };
  const a = replay(c, sample, 0),
    b = replay(c, sample, 7, 5);
  expect(a.slice(0, 5)).toEqual(b.slice(0, 5));
  expect(b[4].fail).toBe(1);
  expect(b.filter((e) => e.title === "Duplicate suppressed")).toHaveLength(98);
  expect(b[3].actor).toBe("Event 100");
  expect(b.at(-1)?.title).toBe("Safe summary copied");
});
test("boundary and positive controls", () => {
  const c = {
    ...generate(sample)[0],
    amount: 10000,
    actor: "Requester",
    late: false,
    deliveries: 1,
    external: false,
  };
  expect(replay(c, sample, 1).at(-1)?.title).toBe("Held for review");
  for (const control of [
    { ...c, amount: 9999 },
    { ...c, actor: "Finance" },
  ])
    expect(replay(control, sample, 0)).toEqual(replay(control, sample, 7));
  expect(
    classify({ ...sample, note: "Our fee model uses private parameters" }),
  ).toContain("pricing mechanics");
  expect(classify({ ...sample, note: "Payment received" })).toEqual([]);
});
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
  const s = {
    ...sample,
    plan: {
      name: w.name,
      paths: paths(w, "review"),
      create: false,
      copy: false,
      unknown: ["validators"],
    },
  };
  expect(
    run(s, 0)
      .findings.slice(1)
      .map((f) => f.count),
  ).toEqual([0, 0]);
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
import { snapshot, assess } from "../src/evidence";
test("sensitive settings never enter the shared snapshot", () => {
  const secret = "Unreleased codename";
  const settings = {
    ...sample,
    aliases: secret,
    note: secret,
    plan: {
      name: secret,
      unknown: [secret],
      paths: [{ reviewed: true, names: [secret, "Done"] }],
      create: true,
      copy: true,
    },
  };
  const safe = snapshot(settings);
  expect(JSON.stringify(safe)).not.toContain(secret);
  expect(safe.sensitivity).toBe(true);
  expect(run(safe, 0).failures).toEqual(run(settings, 0).failures);
  expect(() => snapshot({ ...settings, burst: 1000 })).toThrow();
});
test("ContextVault reads rich text and measures fictional classification controls", () => {
  const fixtures: [string, boolean][] = [
    ["Adjust fees using a margin curve", true],
    ["The spread curve is private", true],
    ["Orchid", true],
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
