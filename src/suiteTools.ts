import {
  run,
  generate,
  replay,
  type Settings,
  testDefaults,
  guards,
  minimumGuards,
  classify,
  introduced,
} from "./model";
import { defaults, labels } from "./profiles";
import { gate, firstDifference, impact, minimize } from "./decision";
import { compareSchedules } from "./race";
import { preview } from "./context";
export type Inputs = Partial<
  Record<
    "seed" | "burst" | "count" | "scenario" | "fork" | "proposal" | "baseline",
    number
  >
> & { profile?: string };
const source = "Generated policy tests";
function bound(n: number, min: number, max: number) {
  if (!Number.isInteger(n) || n < min || n > max)
    throw Error("Expected an integer between " + min + " and " + max);
  return n;
}
const settings = (i: Inputs, shared?: Settings) =>
  shared ?? {
    ...testDefaults,
    ...defaults(i.profile),
    seed: bound(i.seed ?? 17, 1, 999999),
    burst: bound(i.burst ?? 5, 1, 100),
  };
const names = (mask: number, labels = guards) =>
  labels.filter((_, j) => mask & (1 << j));
export function generateTests(i: Inputs, shared?: Settings) {
  const s = {
    ...settings(i, shared),
    count: Math.min(shared?.count ?? 20, bound(i.count ?? 6, 1, 20)),
  };
  const cases = generate(shared ?? s).slice(0, s.count),
    flags = run(s, bound(i.baseline ?? 0, 0, 7), cases).failures;
  return {
    source: s.plan ? "Imported workflow tests" : source,
    coverage: gate(s, 0).unresolved,
    profile: s.profile,
    seed: s.seed,
    cases: cases.map((c, j) => ({
      ...c,
      violations: names(flags[j], labels(s)),
    })),
  };
}
export function comparePolicies(i: Inputs, shared?: Settings) {
  const s = settings(i, shared),
    cases = generate(s),
    a = bound(i.baseline ?? 0, 0, 7),
    b = bound(i.proposal ?? 7, 0, 7);
  const old = run(s, a, cases),
    next = run(s, b, cases);
  return {
    source: s.plan ? "Imported workflow tests" : source,
    coverage: gate(s, 0).unresolved,
    profile: s.profile,
    seed: s.seed,
    ...gate(s, next.failed),
    original: names(a),
    proposed: names(b),
    impact: impact(old, next),
    before: old.failed,
    after: next.failed,
    fixed: old.failures.filter((v, j) => v && !next.failures[j]).length,
    newFailures: next.failures.filter((v, j) => introduced(old.failures[j], v))
      .length,
  };
}
export function replayFailure(i: Inputs, shared?: Settings) {
  const id = bound(i.scenario ?? 1, 1, shared?.count ?? 2000),
    s = shared ?? { ...settings(i), count: id },
    c = generate(s)[id - 1];
  const base = bound(i.baseline ?? 0, 0, 7),
    original = replay(c, s, base),
    fork = bound(i.fork ?? 1, 1, original.length);
  const proposed = replay(c, s, bound(i.proposal ?? 7, 0, 7), fork - 1, base);
  const violation = original.find((x) => x.fail !== undefined)?.fail;
  return {
    source: s.plan ? "Imported workflow tests" : source,
    coverage: gate(s, 0).unresolved,
    profile: s.profile,
    seed: s.seed,
    scenario: id,
    fork,
    minimumWitness:
      violation === undefined ? undefined : minimize(s, c, base, violation),
    firstDifference: firstDifference(original, proposed),
    original,
    proposed,
  };
}
export function checkExposure(i: { example: string }) {
  if (
    typeof i.example !== "string" ||
    !i.example.trim() ||
    i.example.length > 800
  )
    throw Error("Use a short fictional example.");
  const hits = classify({ ...testDefaults, note: i.example });
  return {
    source,
    hits,
    ...preview(i.example, hits, "Finance", "External support"),
  };
}
export function simulateConcurrency(i: Inputs) {
  return { source, ...compareSchedules(i.burst ?? 5) };
}
export function suggestFix(i: Inputs, shared?: Settings) {
  const s = settings(i, shared),
    cases = generate(s),
    mask = minimumGuards(s, cases);
  return {
    source: s.plan ? "Imported workflow tests" : source,
    coverage: gate(s, 0).unresolved,
    profile: s.profile,
    seed: s.seed,
    burst: s.burst,
    ...gate(s, run(s, mask, cases).failed),
    guards: names(mask),
    remaining: run(s, mask, cases).failed,
    removalCost: guards.flatMap((guard, j) =>
      mask & (1 << j)
        ? [{ guard, failures: run(s, mask ^ (1 << j), cases).failed }]
        : [],
    ),
  };
}
