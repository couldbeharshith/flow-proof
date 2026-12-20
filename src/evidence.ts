import { checkpoint } from "./decision";
import { descriptor, isProfile, roles } from "./profiles";
import { classify, testDefaults, type Settings } from "./model";
export function snapshot(s: Settings): Settings {
  const integer = (v: number, max: number) => {
    if (!Number.isInteger(v) || v < 1 || v > max)
      throw Error("Settings outside the supported range.");
    return v;
  };
  const plan = s.plan;
  if (plan) integer(plan.paths.length, 200);
  const profile = isProfile(s.profile) ? s.profile : "payment",
    p = descriptor({ profile });
  return {
    ...testDefaults,
    comparison: s.comparison
      ? {
          baseline: integer(s.comparison.baseline + 1, 8) - 1,
          proposal: integer(s.comparison.proposal + 1, 8) - 1,
        }
      : undefined,
    point: s.point ? checkpoint(s.point, s.count) : undefined,
    profile,
    reviewer: roles.includes(s.reviewer) ? s.reviewer : p.reviewer,
    allReviews: s.allReviews === true,
    requireAuthorSeparation: s.requireAuthorSeparation === true,
    note: p.note,
    aliases: p.aliases,
    seed: integer(s.seed, 999999),
    count: integer(s.count, 2000),
    limit: integer(s.limit, p.max),
    burst: integer(s.burst, 100),
    order: ["Newest first", "Oldest first"].includes(s.order)
      ? s.order
      : "Mixed",
    audience: s.audience === "Public" ? "Public" : p.team,
    contentChecked:
      s.contentChecked === undefined
        ? !!s.note?.trim()
        : s.contentChecked === true,
    sensitivity:
      typeof s.sensitivity === "boolean"
        ? s.sensitivity
        : classify(s).length > 0,
    plan: plan
      ? {
          name: "Saved Jira paths",
          controls: plan.controls === 2 ? 2 : undefined,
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

import { concepts } from "./context";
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
  const matches = concepts(note);
  const registered = aliases
    .split(/\r?\n/)
    .flatMap((line) => line.split("|")[0].split(","))
    .map((v) => v.trim().toLowerCase())
    .filter(Boolean);
  if (registered.some((term) => note.toLowerCase().includes(term)))
    matches.push("Registered concept");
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
