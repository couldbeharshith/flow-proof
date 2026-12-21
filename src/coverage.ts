import { digest } from "./workflow";
import type { Workflow } from "./model";

export function graph(w: Workflow) {
  const keys = new Map(w.nodes.map((n) => [n.id, digest(n.statusId ?? n.id)]));
  if (keys.size !== w.nodes.length || new Set(keys.values()).size !== keys.size)
    throw Error("Ambiguous workflow identity");
  const id = (ref: string) => {
    if (ref === "start" || ref === "*") return ref;
    const value = keys.get(ref);
    if (!value) throw Error("Missing status");
    return value;
  };
  return {
    done: w.nodes.filter((n) => n.done).map((n) => id(n.id)),
    links: w.edges.map((e) => [id(e.from), id(e.to)] as const),
  };
}
export { differences } from "./routeDiff";
