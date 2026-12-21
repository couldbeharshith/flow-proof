type Graph = { done: string[]; links: readonly (readonly [string, string])[] };
function adjacency(value: Graph) {
  const next = new Map<string, Set<string>>();
  for (const [from, to] of value.links) {
    if (!next.has(from)) next.set(from, new Set());
    next.get(from)!.add(to);
  }
  const done = new Set(value.done);
  return {
    done,
    children: (id: string) =>
      done.has(id)
        ? []
        : [
            ...(next.get(id) ?? []),
            ...(id === "start" ? [] : (next.get("*") ?? [])),
          ],
  };
}
// Product search retains whether a path has diverged and visited the required stage.
export function differences(current: Graph, reference: Graph, review: string) {
  const a = adjacency(current),
    b = adjacency(reference);
  const queue = [{ id: "start", seen: false, changed: false, parent: -1 }];
  const found = new Map<boolean, string[]>();
  const visited = new Set<string>();
  for (let i = 0; i < queue.length; i++) {
    const item = queue[i];
    if (a.done.has(item.id)) {
      if ((item.changed || !b.done.has(item.id)) && !found.has(item.seen)) {
        const path: string[] = [];
        for (let j = i; j > 0; j = queue[j].parent) path.push(queue[j].id);
        found.set(item.seen, path.reverse());
      }
      continue;
    }
    const before = new Set(b.children(item.id));
    for (const id of a.children(item.id)) {
      const seen = item.seen || id === review,
        changed = item.changed || !before.has(id);
      const key = JSON.stringify([id, seen, changed]);
      if (visited.has(key)) continue;
      visited.add(key);
      queue.push({ id, seen, changed, parent: i });
    }
  }
  return found;
}
