export type Workflow = {
  name: string;
  nodes: { id: string; statusId?: string; name: string; done: boolean }[];
  edges: {
    from: string;
    to: string;
    transitionId?: string;
    name: string;
    checks?: string[];
  }[];
};
export function inspect(w: Workflow) {
  const reachable = new Set<string>(),
    active = new Set<string>(),
    warnings = new Set<string>();
  function visit(id: string) {
    if (active.has(id))
      warnings.add(
        "Possible cycle through " + w.nodes.find((n) => n.id === id)?.name,
      );
    if (reachable.has(id)) return;
    reachable.add(id);
    active.add(id);
    const next = w.edges.filter((e) => e.from === id || e.from === "*");
    const node = w.nodes.find((n) => n.id === id);
    if (!next.length && node && !node.done)
      warnings.add("Possible dead end at " + node.name);
    next.forEach((e) => visit(e.to));
    active.delete(id);
  }
  w.edges.filter((e) => e.from === "start").forEach((e) => visit(e.to));
  if (!reachable.size) warnings.add("Initial status unknown");
  else
    w.nodes
      .filter((n) => !reachable.has(n.id))
      .forEach((n) => warnings.add("Unreachable from start · " + n.name));
  return [...warnings];
}
export function bypass(w: Workflow, required: string) {
  const queue = [["start"]],
    seen = new Set<string>();
  for (const path of queue) {
    const id = path[path.length - 1];
    if (id === required || seen.has(id)) continue;
    seen.add(id);
    if (w.nodes.some((n) => n.id === id && n.done))
      return path
        .slice(1)
        .map((key) => w.nodes.find((n) => n.id === key)?.name ?? key);
    for (const edge of w.edges)
      if (edge.from === id || (id !== "start" && edge.from === "*"))
        queue.push([...path, edge.to]);
  }
  return [];
}
export function matchTransition(workflow: Workflow, ids: string[]) {
  const nodes = ids.map((id) =>
    workflow.nodes.filter((n) => n.statusId === id),
  );
  if (ids.length !== 2 || nodes.some((group) => group.length !== 1))
    return null;
  const [[from], [to]] = nodes;
  if (from.done || !to.done) return null;
  return workflow.edges.filter(
    (e) => e.to === to.id && (e.from === "*" || e.from === from.id),
  );
}
