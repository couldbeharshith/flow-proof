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
  const routes = paths(w, stage.id);
  if (!routes.length) throw Error("No completion route to verify.");
  return { routes, reviewName: stage.name };
}
const routeKey =
  (w: Workflow) => (route: { names: string[]; reviewed: boolean }) =>
    digest([
      route.names.map(
        (name) => w.nodes.find((n) => n.name === name)?.statusId ?? name,
      ),
      route.reviewed,
    ]);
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
  const { routes: current } = routes(w, source.review);
  const settings = snapshot({
    ...input,
    point: undefined,
    plan: { ...input.plan, paths: current },
  });
  return {
    format: "FlowProof/watch/1" as const,
    source: { ...w.origin, review: source.review },
    settings,
    keys: current.map(routeKey(w)),
    transitions: w.edges.map(edgeKey(w)),
  };
}
export type Watch = ReturnType<typeof watch>;
export function recheck(contract: Watch, w: Workflow) {
  const { source, keys } = contract;
  if (
    contract.format !== "FlowProof/watch/1" ||
    !w.origin ||
    source.id !== w.origin.id
  )
    throw Error("Wrong workflow.");
  const prior = snapshot(contract.settings);
  if (
    !prior.plan ||
    keys.length !== prior.plan.paths.length ||
    !keys.every((k) => /^[a-f0-9]{64}$/.test(k))
  )
    throw Error("Invalid baseline.");
  const { routes: current, reviewName } = routes(w, source.review);
  const key = routeKey(w);
  const latest = new Set(current.map(key));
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
  const lost = keys.filter(
    (k, i) => prior.plan!.paths[i].reviewed && !latest.has(k),
  ).length;
  const added = current.filter((r) => !keys.includes(key(r)));
  const bypasses = added.filter((r) => !r.reviewed);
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
    added.length > 0 ||
    keys.some((k) => !latest.has(k));
  const index = bypasses.length ? current.indexOf(bypasses[0]) : -1;
  return {
    changed,
    transitions,
    addedEdges: newEdges.length,
    lost,
    added: added.length,
    bypass: bypasses.length,
    reviewName,
    route: bypasses[0]?.names,
    caseId: index >= 0 && index < settings.count ? index + 1 : undefined,
    previous: previous.failed,
    failed: proposal.failed,
    settings,
    blocked: !!(lost || bypasses.length || proposal.failed),
  };
}
export type Review = ReturnType<typeof recheck>;
