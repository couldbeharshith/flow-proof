import { classify, sample, type Settings } from "./model";
export function snapshot(s: Settings): Settings {
  const integer = (v: number, max: number) => {
    if (!Number.isInteger(v) || v < 1 || v > max)
      throw Error("Settings outside the supported range.");
    return v;
  };
  const plan = s.plan;
  if (plan) integer(plan.paths.length, 200);
  return {
    ...sample,
    seed: integer(s.seed, 999999),
    count: integer(s.count, 2000),
    limit: integer(s.limit, 1000000),
    burst: integer(s.burst, 100),
    order: ["Newest first", "Oldest first"].includes(s.order)
      ? s.order
      : "Mixed",
    audience: s.audience === "Public" ? "Public" : "Finance",
    sensitivity:
      typeof s.sensitivity === "boolean"
        ? s.sensitivity
        : classify(s).length > 0,
    plan: plan
      ? {
          name: "Saved Jira paths",
          unknown: ["Transition rules and destination access"],
          create: !!plan.create,
          copy: !!plan.copy,
          paths: plan.paths.map((p) => ({
            reviewed: !!p.reviewed,
            names: Array.from(
              { length: integer(p.names.length, 100) },
              (_, i) => "Step " + (i + 1),
            ),
          })),
        }
      : undefined,
  };
}
export function textOf(node: unknown): string {
  if (!node || typeof node !== "object") return "";
  const { text, content } = node as { text?: string; content?: unknown[] };
  return typeof text === "string"
    ? text
    : Array.isArray(content)
      ? content.map(textOf).join(" ")
      : "";
}
export function assess(
  source: { labels: string[]; summary: string; description?: unknown },
  aliases: string,
) {
  const note = source.summary + " " + textOf(source.description);
  const matches = classify({
    ...sample,
    aliases: sample.aliases + ", " + aliases,
    note,
  });
  const explicit = source.labels.includes("flowproof-restricted");
  return {
    restricted: explicit || matches.length > 0,
    reason: explicit
      ? "Restricted label"
      : matches.includes("pricing mechanics")
        ? "Pricing mechanics"
        : matches.includes("payment instructions")
          ? "Payment instructions"
          : matches.includes("unannounced plans")
            ? "Unannounced plans"
            : matches.length
              ? "Registered concept"
              : "No known match",
  };
}
