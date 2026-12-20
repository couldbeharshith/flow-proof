import { backtest, type Sample } from "./backtest";
export type GateCase = {
  format: "FlowProof/gates/1";
  path: number[];
  completion: number;
  gates: number[];
};
export function validateCase({
  format,
  path,
  completion,
  gates,
}: GateCase): GateCase {
  const invalid = () => {
    throw Error("Invalid gate regression");
  };
  if (
    format !== "FlowProof/gates/1" ||
    !Array.isArray(path) ||
    path.length < 2 ||
    path.length > 101 ||
    !Number.isInteger(completion) ||
    completion < 1 ||
    completion >= path.length ||
    !Array.isArray(gates) ||
    gates.length !== 2 ||
    gates[0] === gates[1]
  )
    invalid();
  const seen = new Set<number>();
  for (const id of [...path, ...gates]) {
    if (!Number.isInteger(id) || id < 1 || id > seen.size + 1) invalid();
    seen.add(id);
  }
  const done = new Set(path.slice(completion));
  if ([...path.slice(0, completion), ...gates].some((id) => done.has(id)))
    invalid();
  return { format, path: [...path], completion, gates: [...gates] };
}
export function gateCase(
  sample: Sample,
  index: number,
  first: string,
  second: string,
) {
  const original = backtest(sample, first)[index],
    candidate = backtest(sample, second)[index];
  if (
    [original, candidate].some(
      (r) => !r || r.outcome === "Unavailable" || r.outcome === "Unverified",
    )
  )
    throw Error("Missing status evidence");
  const path = original.path.slice(original.start);
  const completion = path.findIndex((id) =>
    sample.stages.some((s) => s.id === id && s.done),
  );
  const ids = [...new Set([...path, first, second])];
  const alias = (id: string) => ids.indexOf(id) + 1;
  return {
    key: original.key,
    names: ids.map((id) => sample.stages.find((s) => s.id === id)!.name),
    data: validateCase({
      format: "FlowProof/gates/1",
      path: path.map(alias),
      completion,
      gates: [alias(first), alias(second)],
    }),
  };
}
export function gateAt(data: GateCase, index: number) {
  const { path, gates, completion } = data;
  return gates.map((gate) => {
    const visit = path.indexOf(gate);
    if (index < completion)
      return visit >= 0 && visit <= index ? "Visited" : "Waiting";
    return visit < 0 ? "Held" : "Completed";
  });
}
