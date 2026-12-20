export const titles = [
  "Approval bypass",
  "Duplicate tickets",
  "Pricing disclosure",
];
export const guards = [
  "Require independent approval",
  "Deduplicate by request",
  "Redact before sharing",
];
import { descriptor, magnitude, type Profile } from "./profiles";
import type { Plan } from "./import";
import { concepts } from "./context";
export const testDefaults = {
  comparison: undefined as { baseline: number; proposal: number } | undefined,
  point: undefined as import("./decision").Checkpoint | undefined,
  profile: "payment" as Profile,
  reviewer: "Finance",
  allReviews: false,
  requireAuthorSeparation: false,
  count: 1000,
  burst: 5,
  limit: 10000,
  aliases: "",
  audience: "Finance",
  note: "",
  seed: 17,
  plan: undefined as Plan | undefined,
  contentChecked: undefined as boolean | undefined,
  sensitivity: undefined as boolean | undefined,
  order: "Mixed",
};
export type Settings = typeof testDefaults;
export type Scenario = {
  id: number;
  amount: number;
  actor: string;
  deliveries: number;
  external: boolean;
  reverse: boolean;
  late: boolean;
};
export function generate(s: Settings) {
  let state = s.seed | 0;
  const random = () =>
    (state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 2 ** 32;
  const generated = Array.from({ length: s.count }, (_, i) => ({
    id: i + 1,
    amount: [s.limit - 1, s.limit, s.limit + 1, Math.floor(random() * 50000)][
      i % 4
    ],
    actor: ["Requester", "Finance", "No reviewer", "Unauthorized role"][
      Math.floor(random() * 4)
    ],
    deliveries: i % 3 === 0 ? s.burst : 1 + Math.floor(random() * s.burst),
    external: random() < 0.5,
    reverse: random() < 0.5,
    late: random() < 0.2,
  })).map((c) => ({
    ...c,
    reverse: s.order === "Mixed" ? c.reverse : s.order === "Newest first",
  }));
  const p = descriptor(s);
  const control = s.plan ? s.plan.paths.findIndex((v) => v.reviewed) : 0;
  return generated.map((c, i) => {
    const limit = s.limit;
    if (i === control)
      return {
        ...c,
        actor: s.reviewer,
        late: false,
        deliveries: 1,
        amount: limit,
        external: false,
      };
    if (s.plan) {
      const round = Math.floor(i / s.plan.paths.length);
      if (s.plan.controls === 2 && round < 5) {
        const actor = [
          s.reviewer,
          p.author,
          "No reviewer",
          "Unauthorized role",
          s.reviewer,
        ][round];
        return {
          ...c,
          actor,
          amount: limit,
          late: round === 4,
          deliveries: round === 0 || round === 2 ? s.burst : 1,
          external: round === 0 || round === 2,
        };
      }
      const amount = [
        limit,
        limit - 1,
        limit + 1,
        1 + Math.floor(random() * p.max),
      ][round % 4];
      return {
        ...c,
        amount: Math.max(1, Math.min(p.max, amount)),
        actor:
          round === 0
            ? s.reviewer
            : round === 1
              ? p.author
              : round === 2
                ? "No reviewer"
                : c.actor === "Requester"
                  ? p.author
                  : c.actor === "Finance"
                    ? s.reviewer
                    : c.actor,
        deliveries:
          round % 3 === 0 ? s.burst : round % 3 === 1 ? 1 : c.deliveries,
        external: round === 0 || c.external,
        late: round === 0 ? false : c.late,
      };
    }
    const amount =
      s.profile === "payment" || !s.profile
        ? Math.max(1, Math.min(p.max, c.amount))
        : Math.max(
            1,
            Math.min(
              p.max,
              [limit - 1, limit, limit + 1, 1 + (c.amount % p.max)][i % 4],
            ),
          );
    return {
      ...c,
      amount,
      actor:
        c.actor === "Requester"
          ? p.author
          : c.actor === "Finance"
            ? (s.reviewer ?? p.reviewer)
            : c.actor,
    };
  });
}
export function classify(s: Settings) {
  const terms = s.aliases
    .toLowerCase()
    .split(",")
    .map((t) => t.trim())
    .filter(Boolean);
  const hits = terms.filter((t) => s.note.toLowerCase().includes(t));
  hits.push(...concepts(s.note));
  return [...new Set(hits)];
}
export type Step = {
  title: string;
  detail: string;
  actor: string;
  fail?: number;
};
export const introduced = (was: number, now: number) => now & ~was;
export function replay(
  c: Scenario,
  s: Settings,
  mask: number,
  fork = 0,
  baseline = 0,
) {
  const p = descriptor(s),
    reviewer = s.reviewer ?? p.reviewer;
  const steps: Step[] = [];
  const enabled = (flag: number) =>
    Boolean((steps.length >= fork ? mask : baseline) & flag);
  function add(title: string, detail: string, actor: string, fail?: number) {
    steps.push({ title, detail, actor, fail });
  }
  add(
    p.opened,
    p.prefix + "-" + c.id + " · " + magnitude(s, c.amount),
    p.author,
  );
  const path = s.plan?.paths[(c.id - 1) % s.plan.paths.length];
  if (path)
    for (const name of path.names.slice(0, -1))
      add("Entered " + name, "Imported Jira transition", "Workflow");
  const valid = c.actor === reviewer && !c.late && (!path || path.reviewed);
  const violation =
    (s.allReviews ||
      (s.requireAuthorSeparation && c.actor === p.author) ||
      (s.profile === "incident" ? c.amount <= s.limit : c.amount >= s.limit)) &&
    !valid;
  const blocked = violation && enabled(1);
  add(
    blocked ? "Held for review" : p.released,
    path && !path.reviewed
      ? "Approval status skipped"
      : c.late
        ? "Review arrives after processing"
        : c.actor === p.author
          ? p.author + " signed own request"
          : c.actor === reviewer
            ? "Independent review"
            : c.actor === "No reviewer"
              ? "Review missing"
              : "Unauthorized reviewer",
    c.late ? "Automation" : c.actor,
    violation && !blocked ? 0 : undefined,
  );
  if (blocked) return steps;
  if (path)
    add("Entered " + path.names.at(-1), "Completion reached", "Workflow");
  if (s.plan?.create !== false) {
    const ids = Array.from({ length: c.deliveries }, (_, i) => i + 1);
    if (c.reverse) ids.reverse();
    add(
      "Deliveries received",
      ids.length + " concurrent · first event #" + ids[0],
      "Automation",
    );
    for (const id of ids) {
      const repeat = id !== ids[0];
      const suppressed = repeat && enabled(2);
      add(
        suppressed ? "Duplicate suppressed" : "Ticket created",
        suppressed
          ? "Existing operation " + p.prefix + "-" + c.id
          : p.ticket + " OPS-" + c.id + "-" + id,
        "Event " + id,
        repeat && !suppressed ? 1 : undefined,
      );
    }
  }
  if (s.plan?.copy === false) return steps;
  const risk =
    c.external &&
    s.audience !== "Public" &&
    (s.sensitivity ?? classify(s).length > 0);
  const redact = risk && enabled(4);
  add(
    redact ? "Safe summary copied" : "Description copied",
    p.prefix +
      "-" +
      c.id +
      " → " +
      (c.external ? "External support" : p.team) +
      (redact ? " · details removed" : ""),
    "Automation",
    risk && !redact ? 2 : undefined,
  );
  return steps;
}
export function run(s: Settings, mask: number, cases = generate(s)) {
  const findings = titles.map(() => ({
    count: 0,
    example: undefined as Scenario | undefined,
    length: Infinity,
    isolated: false,
  }));
  let controls = 0,
    heldControls = 0;
  let failed = 0,
    held = 0,
    created = 0,
    suppressed = 0,
    redacted = 0;
  const evaluated = {
    ...s,
    sensitivity: s.sensitivity ?? classify(s).length > 0,
  };
  const failures = cases.map((c) => {
    const steps = replay(c, evaluated, mask);
    const route = s.plan?.paths[(c.id - 1) % s.plan.paths.length];
    if (
      c.actor === (s.reviewer ?? descriptor(s).reviewer) &&
      !c.late &&
      !c.external &&
      c.deliveries === 1 &&
      (!route || route.reviewed)
    ) {
      controls++;
      if (steps.some((step) => step.title === "Held for review"))
        heldControls++;
    }
    for (const step of steps) {
      if (step.title === "Held for review") held++;
      if (step.title === "Ticket created") created++;
      if (step.title === "Duplicate suppressed") suppressed++;
      if (step.title === "Safe summary copied") redacted++;
    }
    let flags = 0;
    findings.forEach((f, i) => {
      const index = steps.findIndex((step) => step.fail === i);
      if (index < 0) return;
      flags |= 1 << i;
      f.count++;
      const isolated = !steps
        .slice(0, index)
        .some((step) => step.fail !== undefined);
      if (
        !f.example ||
        (isolated && !f.isolated) ||
        (isolated === f.isolated &&
          (index + 1 < f.length ||
            (index + 1 === f.length && c.deliveries < f.example.deliveries)))
      ) {
        f.length = index + 1;
        f.example = c;
        f.isolated = isolated;
      }
    });
    if (flags) failed++;
    return flags;
  });
  return {
    failed,
    findings,
    failures,
    held,
    created,
    suppressed,
    redacted,
    controls,
    heldControls,
  };
}
export const guardOptions = [0, 1, 2, 4, 3, 5, 6, 7];
export function minimumGuards(settings: Settings, cases = generate(settings)) {
  return guardOptions.find((mask) => !run(settings, mask, cases).failed) ?? 7;
}

export type Workflow = {
  origin?: { id: string; revision: string };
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

export function requireFinalReview(w: Workflow, review: string): Workflow {
  if (!w.nodes.some((n) => n.id === review && !n.done))
    throw Error("Choose a review status");
  const done = new Set(w.nodes.filter((n) => n.done).map((n) => n.id));
  return {
    ...w,
    edges: w.edges.flatMap((e) => {
      if (!done.has(e.to) || e.from === "start" || done.has(e.from)) return [e];
      if (e.from === "*")
        return [
          { ...e, from: review },
          ...Array.from(done, (from) => ({ ...e, from })),
        ];
      return e.from === review ? [e] : [];
    }),
  };
}
