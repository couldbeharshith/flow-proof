import type { Workflow } from "./model";
export type Path = { names: string[]; reviewed: boolean };
export type Plan = {
  controls?: 2;
  source?: { id: string; revision: string; review: string };
  name: string;
  paths: Path[];
  unknown: string[];
  create: boolean;
  copy: boolean;
};
export function paths(
  w: Workflow,
  review: string,
  coverage?: { partial: boolean },
): Path[] {
  const queue = [
      {
        id: "start",
        names: [] as string[],
        reviewed: false,
        visited: [] as string[],
      },
    ],
    seen = new Map<string, number>(),
    out: Path[] = [];
  for (const item of queue) {
    const key = JSON.stringify([item.id, item.reviewed]);
    const count = seen.get(key) ?? 0;
    if (count >= 4 || item.names.length > 100) {
      if (coverage) coverage.partial = true;
      continue;
    }
    seen.set(key, count + 1);
    const node = w.nodes.find((n) => n.id === item.id);
    if (node?.done) {
      if (
        !out.some(
          (p) =>
            p.reviewed === item.reviewed &&
            JSON.stringify(p.names) === JSON.stringify(item.names),
        )
      )
        out.push({ names: item.names, reviewed: item.reviewed });
      if (out.length === 200) {
        if (coverage) coverage.partial = true;
        break;
      }
      continue;
    }
    for (const edge of w.edges) {
      if (edge.from !== item.id && !(edge.from === "*" && item.id !== "start"))
        continue;
      const dest = w.nodes.find((n) => n.id === edge.to);
      if (
        coverage &&
        (!dest || item.visited.includes(dest.id) || queue.length >= 10000)
      )
        coverage.partial = true;
      if (dest && !item.visited.includes(dest.id) && queue.length < 10000)
        queue.push({
          visited: [...item.visited, dest.id],
          id: dest.id,
          names: [...item.names, dest.name],
          reviewed: item.reviewed || dest.id === review,
        });
    }
  }
  return out;
}
export function automation(raw: unknown) {
  if (
    !raw ||
    typeof raw !== "object" ||
    !("rules" in raw) ||
    !Array.isArray(raw.rules)
  )
    throw Error("Expected a Jira automation rules export.");
  let create = false,
    copy = false;
  const unknown = new Set<string>();
  function visit(c: any, depth = 0) {
    if (depth > 20 || !c || typeof c.type !== "string")
      throw Error("Malformed automation component.");
    const type = c.type.toLowerCase();
    if (["jira.issue.create", "jira.issue.clone"].includes(type)) {
      create = true;
      if (
        type.endsWith(".clone") ||
        /issue\.description|"fieldId"\s*:\s*"description"[^}]*"type"\s*:\s*"COPY"/i.test(
          JSON.stringify(c.value),
        )
      )
        copy = true;
    } else if (
      ["jira.issue.edit", "jira.issue.comment"].includes(type) &&
      /issue\.description/i.test(JSON.stringify(c.value))
    )
      copy = true;
    else unknown.add(c.type);
    for (const child of [...(c.children ?? []), ...(c.conditions ?? [])])
      visit(child, depth + 1);
  }
  const names: string[] = [];
  const effects: {
    name: string;
    create: boolean;
    copy: boolean;
    unknown: string[];
  }[] = [];
  for (const rule of raw.rules) {
    if (rule.state === "DISABLED") continue;
    create = false;
    copy = false;
    unknown.clear();
    names.push(String(rule.name));
    if (rule.trigger) unknown.add("Trigger timing");
    for (const c of rule.components ?? []) visit(c);
    effects.push({
      name: String(rule.name),
      create,
      copy,
      unknown: [...unknown],
    });
  }
  if (!names.length) throw Error("No enabled rules found.");
  const gaps = new Set(effects.flatMap((e) => e.unknown));
  gaps.add("Destination permissions and smart values");
  if (effects.length > 1) gaps.add("Interactions between rules");
  return {
    create: effects.some((e) => e.create),
    copy: effects.some((e) => e.copy),
    names,
    effects,
    unknown: [...gaps],
  };
}
