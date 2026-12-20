import type { Sample } from "./backtest";
import { requireFinalReview, type Workflow } from "./model";

export function rehearse(sample: Sample, workflow: Workflow, review: string) {
  const draft = requireFinalReview(workflow, review);
  const done = new Set(sample.stages.filter((s) => s.done).map((s) => s.id));
  const match = (id: string) => workflow.nodes.filter((n) => n.statusId === id);
  return sample.rows.map(({ path, key, gap }) => {
    const end = path.findLastIndex((id) => !done.has(id));
    const unknown = {
      key,
      outcome: "Unverified",
      edge: "No comparable completion",
    };
    if (gap || end < 0 || end + 1 >= path.length) return unknown;
    const a = match(path[end]),
      b = match(path[end + 1]);
    if (a.length !== 1 || b.length !== 1 || a[0].done || !b[0].done)
      return { ...unknown, edge: "Different status mapping" };
    const from = a[0],
      to = b[0];
    const allows = (w: Workflow) =>
      w.edges.some(
        (e) => e.to === to.id && (e.from === from.id || e.from === "*"),
      );
    const edge = from.name + " → " + to.name;
    if (!allows(workflow))
      return { ...unknown, edge: edge + " · absent from import" };
    return { key, edge, outcome: allows(draft) ? "Retained" : "Would block" };
  });
}
