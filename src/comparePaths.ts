import { snapshot } from "./evidence";
import { generate, run, type Settings } from "./model";

function validated(text: string) {
  const { format, settings } = JSON.parse(text);
  if (
    format !== "FlowProof/1" ||
    !Array.isArray(settings?.plan?.paths) ||
    settings.plan.paths.some(
      (p: any) => typeof p?.reviewed !== "boolean" || !Array.isArray(p.names),
    )
  )
    throw Error("Supply two workflow evidence exports with paths");
  return snapshot(settings);
}

export function comparePaths(original: string, candidate: string) {
  const base = validated(original),
    other = validated(candidate);
  const proposed = {
    ...base,
    plan: { ...base.plan!, paths: other.plan!.paths },
  };
  const cases = generate(base);
  const assess = (s: Settings, mask: number) => {
    const result = run(s, mask, cases);
    return {
      bypasses: result.findings[0].count,
      heldControls: result.heldControls,
      controls: result.controls,
      violations: result.failures.map((flags) => Boolean(flags & 1)),
    };
  };
  const { violations: before, ...baseline } = assess(base, 0);
  const { violations: after, ...repaired } = assess(proposed, 0);
  const { violations, ...withIndependentReview } = assess(proposed, 1);
  return {
    scope:
      "Modeled approvals only. Original inputs and policy, round-robin route assignment.",
    seed: base.seed,
    cases: cases.length,
    baseline,
    repaired,
    withIndependentReview,
    resolved: before.filter((had, i) => had && !after[i]).length,
    introduced: after.filter((has, i) => has && !before[i]).length,
  };
}
