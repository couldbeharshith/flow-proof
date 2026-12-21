import { firstDifference, gate } from "./decision";
import { snapshot } from "./evidence";
import { generate, replay, type Settings, type Step } from "./model";
export const expectations = [
  "Complete safely",
  "Hold for review",
  "Suppress duplicates",
  "Redact copy",
] as const;
export type Expectation = (typeof expectations)[number];
export type Regression = {
  settings: Settings;
  id: number;
  expected: Expectation;
  reference: number;
};
export function regression(
  settings: Settings,
  id: number,
  expected: Expectation,
  reference: number,
): Regression {
  const safe = snapshot({ ...settings, point: undefined });
  if (
    !Number.isInteger(id) ||
    id < 1 ||
    id > safe.count ||
    !expectations.includes(expected) ||
    !Number.isInteger(reference) ||
    reference < 0 ||
    reference > 7
  )
    throw Error("Invalid regression");
  return { settings: safe, id, expected, reference };
}
export function satisfies(trace: Step[], expected: Expectation) {
  const has = (title: string) => trace.some((step) => step.title === title);
  if (trace.some((step) => step.fail !== undefined)) return false;
  if (expected === "Hold for review") return has("Held for review");
  if (has("Held for review")) return false;
  if (expected === "Suppress duplicates")
    return (
      has("Duplicate suppressed") &&
      trace.filter((t) => t.title === "Ticket created").length === 1
    );
  if (expected === "Redact copy") return has("Safe summary copied");
  return true;
}
export function evaluateCase(
  { settings, id, reference, expected }: Regression,
  mask: number,
) {
  const c = generate(settings)[id - 1];
  const a = replay(c, settings, reference),
    b = replay(c, settings, mask);
  const before = satisfies(a, expected),
    after = satisfies(b, expected);
  const event = firstDifference(a, b);
  return {
    before,
    after,
    event,
    status: !after
      ? before
        ? "Regressed"
        : "Failing"
      : gate(settings, 0).unresolved.length
        ? "Unverified"
        : before
          ? "Preserved"
          : "Fixed",
    unresolved: gate(settings, 0).unresolved,
  };
}
export function examples(settings: Settings) {
  const safe = snapshot(settings),
    cases = generate(safe);
  return expectations.flatMap((expected) => {
    const isolated = cases.find((c) => {
      if (expected === "Suppress duplicates" && !c.external && c.deliveries > 1)
        return satisfies(replay(c, safe, 7), expected);
      if (expected === "Redact copy" && c.external && c.deliveries === 1)
        return satisfies(replay(c, safe, 7), expected);
      return false;
    });
    const match =
      isolated ??
      cases.find((c) => {
        if (
          expected === "Complete safely" &&
          (c.actor !== safe.reviewer ||
            c.external ||
            c.late ||
            c.deliveries !== 1)
        )
          return false;
        return satisfies(replay(c, safe, 7), expected);
      });
    return match ? [regression(safe, match.id, expected, 7)] : [];
  });
}

export const checkLimit = 24;
export function exportChecks(rows: Regression[]) {
  if (!rows.length || rows.length > checkLimit)
    throw Error("Invalid check count");
  const versioned = rows.some((r) => r.settings.plan?.controls === 2);
  return JSON.stringify({
    format: versioned ? "FlowProof/checks/2" : "FlowProof/checks/1",
    checks: rows.map((r) => {
      const { settings: s, ...item } = regression(
        r.settings,
        r.id,
        r.expected,
        r.reference,
      );
      const { plan, point, note, aliases, comparison, ...policy } = s;
      return {
        ...item,
        policy,
        routes: plan
          ? {
              controls: versioned ? (plan.controls ?? 1) : undefined,
              create: plan.create,
              copy: plan.copy,
              paths: plan.paths.map((p) => [p.names.length, p.reviewed]),
            }
          : undefined,
      };
    }),
  });
}
export function importChecks(text: string): Regression[] {
  const bad = (): never => {
    throw Error("Invalid regression bundle");
  };
  if (text.length > 250000) return bad();
  const input = JSON.parse(text);
  if (
    (input?.format !== "FlowProof/checks/1" &&
      input?.format !== "FlowProof/checks/2") ||
    !Array.isArray(input.checks) ||
    !input.checks.length ||
    input.checks.length > checkLimit
  )
    return bad();
  return input.checks.map((item: any) => {
    const { policy, routes, id, expected, reference } = item;
    if (typeof policy?.sensitivity !== "boolean") return bad();
    let plan;
    if (routes !== undefined) {
      if (
        input.format === "FlowProof/checks/2"
          ? ![1, 2].includes(routes?.controls)
          : routes?.controls !== undefined
      )
        return bad();
      if (
        !Array.isArray(routes.paths) ||
        !routes.paths.length ||
        routes.paths.length > 200 ||
        typeof routes.create !== "boolean" ||
        typeof routes.copy !== "boolean"
      )
        return bad();
      plan = {
        controls: routes.controls === 2 ? (2 as const) : undefined,
        name: "Saved Jira paths",
        unknown: ["Transition rules and destination access"],
        create: routes.create,
        copy: routes.copy,
        paths: routes.paths.map((pair: unknown) => {
          if (
            !Array.isArray(pair) ||
            pair.length !== 2 ||
            !Number.isInteger(pair[0]) ||
            pair[0] < 1 ||
            pair[0] > 100 ||
            typeof pair[1] !== "boolean"
          )
            return bad();
          return { names: Array(pair[0]).fill(""), reviewed: pair[1] };
        }),
      };
    }
    const row = regression({ ...policy, plan }, id, expected, reference);
    const canonical = JSON.parse(exportChecks([row])).checks[0].policy;
    if (
      Object.keys(policy).length !== Object.keys(canonical).length ||
      Object.keys(canonical).some((k) => policy[k] !== canonical[k])
    )
      return bad();
    return row;
  });
}
