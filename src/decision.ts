import {
  generate,
  replay,
  type Scenario,
  type Settings,
  type Step,
  run,
  guards,
  introduced,
} from "./model";
import { snapshot } from "./evidence";
import { labels } from "./profiles";

export type Checkpoint = {
  scenario: number;
  baseline: number;
  mask: number;
  fork: number;
  event: number;
};
export function checkpoint(value: Checkpoint, count: number): Checkpoint {
  const check = (v: number, max: number, min = 0) => {
    if (!Number.isInteger(v) || v < min || v > max)
      throw Error("Invalid replay coordinate");
    return v;
  };
  return {
    scenario: check(value.scenario, count, 1),
    baseline: check(value.baseline, 7),
    mask: check(value.mask, 7),
    fork: check(value.fork, 210),
    event: check(value.event, 210),
  };
}
export function minimize(
  s: Settings,
  c: Scenario,
  guard: number,
  target: number,
  fork = 0,
  base = 0,
) {
  let attempts = 0;
  // Vary delivery multiplicity only. Imported route steps and review facts stay mandatory.
  for (let deliveries = 1; deliveries <= c.deliveries; deliveries++) {
    const steps = replay({ ...c, deliveries }, s, guard, fork, base);
    attempts++;
    const index = steps.findIndex((x) => x.fail === target);
    if (index >= 0)
      return { steps: steps.slice(0, index + 1), attempts, deliveries };
  }
  return null;
}
export function gate(s: Settings, failed: number) {
  const unresolved = s.plan
    ? Array.from(
        new Set([
          "Live transition permissions",
          "Trigger behavior",
          ...s.plan.unknown,
        ]),
      )
    : [];
  if (s.plan?.copy !== false && !(s.contentChecked ?? s.note.trim()))
    unresolved.push("No description tested for disclosure");
  if (s.plan && s.plan.paths.length > s.count)
    unresolved.push("Unexercised routes");
  return {
    decision: failed
      ? "Blocked"
      : unresolved.length
        ? "Unverified"
        : "Simulation clear",
    unresolved,
  };
}
export function impact(
  base: ReturnType<typeof run>,
  next: ReturnType<typeof run>,
) {
  const newCases = next.failures.filter((v, i) =>
    introduced(base.failures[i], v),
  ).length;
  return {
    newCases,
    fixed: base.failures.filter((v, i) => v && !next.failures[i]).length,
    remaining: next.failed - newCases,
    tasks: [base.created, next.created],
    exposures: [base.findings[2].count, next.findings[2].count],
    validControls: next.controls,
    validControlsHeld: next.heldControls,
  };
}
export function report(s: Settings, point: Checkpoint) {
  const safe = snapshot({ ...s, point: undefined }),
    cases = generate(safe),
    c = cases[point.scenario - 1];
  const base = run(safe, point.baseline, cases),
    next = run(safe, point.mask, cases);
  const stats = impact(base, next);
  const remaining = next.findings.map((f, i) => ({
    policy: labels(safe)[i],
    affected: f.count,
    guard: guards[i],
  }));
  return {
    format: "FlowProof/1",
    settings: { ...safe, note: "", aliases: "" },
    point,
    ...gate(safe, next.failed),
    scope: "Modeled inputs only. Suite guards apply from the start.",
    before: base.failed,
    after: next.failed,
    newCases: stats.newCases,
    impact: stats,
    remaining,
    baseline: replay(c, safe, point.baseline),
    candidate: replay(c, safe, point.mask, point.fork, point.baseline),
  };
}
export function firstDifference(a: Step[], b: Step[]) {
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    const x = a[i],
      y = b[i];
    if (
      !x ||
      !y ||
      x.title !== y.title ||
      x.fail !== y.fail ||
      x.actor !== y.actor ||
      x.detail !== y.detail
    )
      return i + 1;
  }
  return null;
}
export function explainFork(original: Step[], candidate: Step[], fork: number) {
  const difference = firstDifference(original, candidate);
  const failure = candidate.findIndex((s) => s.fail !== undefined);
  const change =
    difference === null
      ? "The traces are identical. No event changed."
      : `First change at event ${difference} from “${original[difference - 1]?.title ?? "Ended"}” to “${candidate[difference - 1]?.title ?? "Ended"}”.`;
  const outcome =
    failure < 0
      ? "The selected proposal has no modeled failure."
      : `The selected proposal fails at event ${failure + 1} (“${candidate[failure].title}”, ${candidate[failure].detail}).`;
  const timing =
    failure >= 0 && failure < fork
      ? `The fork at event ${fork + 1} is too late to change event ${failure + 1}. Earlier events are preserved.`
      : `The proposed guards start at event ${fork + 1}.`;
  return {
    difference,
    stillFails: failure >= 0,
    summary: [outcome, timing, change].join(" "),
  };
}

export function eventState(trace: Step[], pos: number) {
  const active = trace.slice(0, pos + 1);
  return [
    active.filter((s) => s.title === "Ticket created").length + " created",
    active.filter((s) => s.title === "Duplicate suppressed").length +
      " suppressed",
    active.some((s) => s.title === "Held for review")
      ? "Held"
      : active.some((s) => s.title === "Safe summary copied")
        ? "Redacted"
        : active.some((s) => s.title === "Description copied")
          ? "Copied"
          : "No copy",
  ].join(" · ");
}
