import { firstDifference } from "./decision";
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
  const c = generate({ ...settings, count: id })[id - 1];
  const a = replay(c, settings, reference),
    b = replay(c, settings, mask);
  const before = satisfies(a, expected),
    after = satisfies(b, expected);
  const event = firstDifference(a, b);
  return {
    before,
    after,
    event,
    status: settings.plan
      ? "Unverified"
      : before
        ? after
          ? "Preserved"
          : "Regressed"
        : after
          ? "Fixed"
          : "Failing",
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
