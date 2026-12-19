import type { Workflow } from "./model";
export type Path = { names: string[]; reviewed: boolean };
export type Plan = {
  name: string;
  paths: Path[];
  unknown: string[];
  create: boolean;
  copy: boolean;
};
export function paths(w: Workflow, review: string): Path[] {
  const queue = [{ id: "start", names: [] as string[], reviewed: false }],
    seen = new Set<string>(),
    out: Path[] = [];
  for (const item of queue) {
    const key = JSON.stringify([item.id, item.reviewed]);
    if (seen.has(key)) continue;
    seen.add(key);
    const node = w.nodes.find((n) => n.id === item.id);
    if (node?.done) {
      out.push({ names: item.names, reviewed: item.reviewed });
      continue;
    }
    for (const edge of w.edges) {
      if (edge.from !== item.id && !(edge.from === "*" && item.id !== "start"))
        continue;
      const dest = w.nodes.find((n) => n.id === edge.to);
      if (dest)
        queue.push({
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
  for (const rule of raw.rules) {
    if (rule.state === "DISABLED") continue;
    names.push(String(rule.name));
    if (rule.trigger) unknown.add("Trigger timing");
    for (const c of rule.components ?? []) visit(c);
  }
  if (!names.length) throw Error("No enabled rules found.");
  unknown.add("Destination permissions and smart values");
  return { create, copy, names, unknown: [...unknown] };
}
