import { digest, decodeWorkflow } from "./workflow";
import type { Workflow } from "./model";
export type Raw = { statuses: any[]; workflows: [any] };
export type Commit = {
  id: number;
  branch: string;
  parents: number[];
  time: number;
  author: string;
  message: string;
  hash: string;
  source?: number;
};
export type Index = {
  heads: Record<string, number>;
  tags: Record<string, number>;
  log: Commit[];
};
export type Entry = { index: Index; data: Raw };
export type View = Index & {
  selected: number;
  live: boolean;
  current: Workflow;
  original: Workflow;
  changes: Change[];
  revision: string;
  id: string;
  conflicts: string[];
  preview: string;
  created?: string;
};
type Change = {
  key: string;
  label: string;
  before: string;
  after: string;
  kind: string;
};
export function canonical(data: Raw) {
  const w = data.workflows[0];
  const rows = new Map<string, any>([
    [
      "Workflow",
      {
        name: w.name,
        description: w.description,
        scope: w.scope,
        startPointLayout: w.startPointLayout,
      },
    ],
  ]);
  for (const s of w.statuses)
    rows.set("Status " + s.statusReference, {
      node: s,
      status: data.statuses.find(
        (v) => v.statusReference === s.statusReference,
      ),
    });
  for (const t of w.transitions) rows.set("Transition " + t.id, t);
  if (rows.size !== 1 + w.statuses.length + w.transitions.length)
    throw Error("Ambiguous workflow identifiers");
  return rows;
}
export const hash = (data: Raw) => digest(Object.fromEntries(canonical(data)));
const equal = (a: any, b: any) =>
  a === b || (a !== undefined && b !== undefined && digest(a) === digest(b));
function describe(data: Raw, key: string, row: any) {
  if (!row) return "";
  if (row.status) return row.status.name + " · " + row.status.statusCategory;
  if (!key.startsWith("Transition ")) return row.name;
  const name = (id: string) =>
    data.statuses.find((s) => s.statusReference === id)?.name ?? id;
  return (
    (row.type === "GLOBAL"
      ? "Any status"
      : row.type === "INITIAL"
        ? "Start"
        : row.links.map((l: any) => name(l.fromStatusReference)).join(", ")) +
    " → " +
    name(row.toStatusReference)
  );
}
export function changes(left: Raw, right: Raw) {
  const a = canonical(left),
    b = canonical(right),
    list: Change[] = [];
  for (const key of new Set([...a.keys(), ...b.keys()])) {
    const x = a.get(key),
      y = b.get(key);
    if (equal(x, y)) continue;
    const fields =
      x && y
        ? [...new Set([...Object.keys(x), ...Object.keys(y)])]
            .filter((k) => !equal(x[k], y[k]))
            .join(", ")
        : "";
    list.push({
      key,
      label: (y?.name ?? x?.name ?? key) + (fields ? " · " + fields : ""),
      before:
        (x?.name && y?.name && x.name !== y.name ? x.name + " · " : "") +
        describe(left, key, x),
      after: describe(right, key, y),
      kind: !x ? "Added" : !y ? "Removed" : "Changed",
    });
  }
  return list;
}
export function ancestor(log: Commit[], a: number, b: number) {
  const lineage = (id: number) => {
    const seen = new Set([id]);
    for (const n of seen) for (const p of log[n - 1].parents) seen.add(p);
    return seen;
  };
  const x = lineage(a),
    y = lineage(b);
  const shared = [...x].filter((n) => y.has(n));
  if (!shared.length) throw Error("No common version");
  const id = Math.max(...shared);
  const older = lineage(id);
  if (shared.some((n) => !older.has(n)))
    throw Error(
      "Multiple merge bases. Recreate this branch from the latest main version.",
    );
  return id;
}
export function merge(
  base: Raw,
  ours: Raw,
  theirs: Raw,
  resolutions: Record<string, string> = {},
) {
  const a = canonical(base),
    b = canonical(ours),
    c = canonical(theirs),
    out = new Map(b),
    conflicts: string[] = [];
  for (const k of new Set([...a.keys(), ...b.keys(), ...c.keys()])) {
    if (equal(c.get(k), a.get(k)) || equal(c.get(k), b.get(k))) continue;
    if (!equal(b.get(k), a.get(k))) {
      if (resolutions[k] === "main") continue;
      if (resolutions[k] !== "branch") {
        conflicts.push(k);
        continue;
      }
    }
    if (c.has(k)) out.set(k, c.get(k));
    else out.delete(k);
  }
  const data = structuredClone(ours),
    w = data.workflows[0];
  Object.assign(w, out.get("Workflow"));
  const statuses = [...out]
    .filter(([k]) => k.startsWith("Status "))
    .map(([, v]) => v);
  data.statuses = statuses.map((s) => s.status);
  w.statuses = statuses.map((s) => s.node);
  w.transitions = [...out]
    .filter(([k]) => k.startsWith("Transition "))
    .map(([, v]) => v);
  if (!conflicts.length) verify(data);
  return { data, conflicts };
}
export function verify(data: Raw) {
  const w = decodeWorkflow(data),
    ids = new Set(w.nodes.map((s) => s.id));
  if (
    !w.edges.some((e) => e.from === "start") ||
    w.edges.some(
      (e) =>
        !ids.has(e.to) ||
        (!["*", "start"].includes(e.from) && !ids.has(e.from)),
    )
  )
    throw Error("Missing status or initial transition");
  canonical(data);
}
export type Edit = {
  id?: string;
  name: string;
  from: string;
  to: string;
  remove?: boolean;
};
export function edit(source: Raw, input: Edit) {
  const data = structuredClone(source),
    w = data.workflows[0],
    ts: any[] = w.transitions;
  const old = ts.find((t) => t.id === input.id);
  if (input.id && (!old || old.type !== "DIRECTED" || old.links.length !== 1))
    throw Error("Only direct single-source transitions can be edited here");
  if (input.remove && old) w.transitions = ts.filter((t) => t !== old);
  else {
    const name = String(input.name ?? "").trim();
    if (
      !name ||
      name.length > 80 ||
      !input.from ||
      !input.to ||
      input.from === input.to ||
      [input.to, input.from].some(
        (id) => !w.statuses.some((s: any) => s.statusReference === id),
      )
    )
      throw Error("Choose two different statuses and a transition name");
    const next = old ?? {
      id: String(Math.max(1, ...ts.map((t) => Number(t.id))) + 10),
      type: "DIRECTED",
      actions: [],
      validators: [],
      properties: {},
      triggers: [],
      description: "",
    };
    if (!/^\d+$/.test(next.id))
      throw Error("Unsupported transition identifier");
    Object.assign(next, {
      name,
      toStatusReference: input.to,
      links: [{ ...old?.links[0], fromStatusReference: input.from }],
    });
    if (!old) ts.push(next);
  }
  verify(data);
  return data;
}
export function copyPayload(source: Raw, name: string) {
  const {
    statuses,
    workflows: [w],
  } = structuredClone(source);
  if (
    w.scope?.type !== "GLOBAL" ||
    statuses.some((s) => s.scope?.type !== "GLOBAL")
  )
    throw Error("Only global workflows and global statuses can be copied");
  if (
    w.transitions.some(
      (t: any) =>
        t.triggers?.length ||
        (JSON.stringify(t).includes('"ruleKey":"') &&
          [...JSON.stringify(t).matchAll(/"ruleKey":"([^"]+)"/g)].some(
            (m) => !m[1].startsWith("system:"),
          )),
    )
  )
    throw Error("External rules or triggers require manual migration");
  const { id, version, isEditable, scope, ...draft } = w;
  for (const s of draft.statuses) delete s.deprecated;
  return {
    scope: { type: "GLOBAL" },
    statuses: statuses.map(({ id, statusReference, name, statusCategory }) => ({
      id,
      statusReference,
      name,
      statusCategory,
    })),
    workflows: [{ ...draft, name }],
  };
}
