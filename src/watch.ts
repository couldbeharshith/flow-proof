import { graph, differences } from "./coverage";
import { paths } from "./import";
import { snapshot } from "./evidence";
import { run, type Settings, type Workflow } from "./model";
import { digest } from "./workflow";

export type Source = NonNullable<NonNullable<Settings["plan"]>["source"]>;
function routes(w: Workflow, review: string) {
  const stage = w.nodes.find((n) => n.statusId === review && !n.done);
  if (!stage)
    throw Error(
      "The required stage was removed or became a completion status.",
    );
  const coverage = { partial: false };
  const routes = paths(w, stage.id, coverage);
  if (!routes.length) throw Error("No completion route to verify.");
  return { routes, reviewName: stage.name, partial: coverage.partial };
}
const edgeKey = (w: Workflow) => (edge: Workflow["edges"][number]) => {
  const id = (ref: string) =>
    w.nodes.find((n) => n.id === ref)?.statusId ?? ref;
  return digest([edge.transitionId, id(edge.from), id(edge.to)]);
};
export function watch(w: Workflow, source: Source, input: Settings) {
  if (
    !w.origin ||
    w.origin.id !== source.id ||
    w.origin.revision !== source.revision ||
    !input.plan
  )
    throw Error("Reimport the current version before watching.");
  const { routes: current, partial } = routes(w, source.review);
  const settings = snapshot({
    ...input,
    point: undefined,
    plan: { ...input.plan, paths: current },
  });
  return {
    format: "FlowProof/watch/2" as const,
    topology: graph(w),
    partial,
    source: { ...w.origin, review: source.review },
    settings,

    transitions: w.edges.map(edgeKey(w)),
  };
}
export type Watch = ReturnType<typeof watch>;
export function recheck(contract: Watch, w: Workflow) {
  const { source } = contract;
  if (
    contract.format !== "FlowProof/watch/2" ||
    !w.origin ||
    source.id !== w.origin.id
  )
    throw Error("Wrong workflow.");
  const prior = snapshot(contract.settings);
  if (
    !prior.plan ||
    !contract.topology?.links?.length ||
    !contract.topology.done?.length ||
    !contract.topology.links.every(
      (pair) =>
        Array.isArray(pair) &&
        pair.length === 2 &&
        pair.every(
          (v) => typeof v === "string" && /^(?:start|\*|[a-f0-9]{64})$/.test(v),
        ),
    )
  )
    throw Error("Invalid baseline");
  const {
    routes: current,
    reviewName,
    partial: limited,
  } = routes(w, source.review);

  const priorEdges = new Set(contract.transitions ?? []);
  const newEdges = contract.transitions
    ? w.edges.filter((e) => !priorEdges.has(edgeKey(w)(e)))
    : [];
  const name = (id: string) =>
    id === "*"
      ? "Any status"
      : id === "start"
        ? "Start"
        : (w.nodes.find((n) => n.id === id)?.name ?? "Unknown");
  const transitions = newEdges
    .slice(0, 10)
    .map((e) => ({ name: e.name, from: name(e.from), to: name(e.to) }));
  const topology = graph(w);
  const review = digest(source.review);
  const additions = differences(topology, contract.topology, review);
  const removals = differences(contract.topology, topology, review);
  const lost = Number(removals.has(true));
  const ids = additions.get(false);
  const names = new Map(
    w.nodes.map((n) => [digest(n.statusId ?? n.id), n.name]),
  );
  const route = ids?.map((id) => names.get(id)!);
  const partial = contract.partial || limited;
  let index = route
    ? current.findIndex(
        (r) => !r.reviewed && JSON.stringify(r.names) === JSON.stringify(route),
      )
    : -1;
  if (route && route.length <= 100 && (index < 0 || index >= prior.count)) {
    current.unshift({ names: route, reviewed: false });
    current.splice(200);
    index = 0;
  }
  const settings: Settings = {
    ...prior,
    plan: {
      ...prior.plan,
      name: w.name,
      source: { ...w.origin, review: source.review },
      paths: current,
      unknown: [
        "Transition rules and destination access",
        "Automation effects retained from baseline",
      ],
    },
  };
  const mask = settings.comparison?.proposal ?? 7;
  const previous = run(prior, mask),
    proposal = run(settings, mask);
  const changed =
    source.revision !== w.origin.revision ||
    additions.size > 0 ||
    removals.size > 0;
  return {
    changed,
    transitions,
    addedEdges: newEdges.length,
    lost,
    partial,
    bypass: Number(!!ids),
    reviewName,
    route,
    caseId: index >= 0 && index < settings.count ? index + 1 : undefined,
    previous: previous.failed,
    failed: proposal.failed,
    settings,
    blocked: !!(lost || ids || proposal.failed),
  };
}
export type Review = ReturnType<typeof recheck>;
