import { gateAt, validateCase } from "./gates";

export function replayFailure({ evidence }: { evidence: string }) {
  if (typeof evidence !== "string" || evidence.length > 4096)
    throw Error("Choose a numbered FlowProof gate file.");
  const data = validateCase(JSON.parse(evidence));
  const outcomes = gateAt(data, data.completion);
  return {
    source: "Supplied status history, origin unverified",
    observedStages: data.path,
    completionEvent: data.completion + 1,
    requirements: data.gates.map((stage, i) => ({
      stage,
      visitEvent: data.path.includes(stage)
        ? data.path.indexOf(stage) + 1
        : null,
      outcome: outcomes[i] === "Completed" ? "Stage visited" : "Stage missing",
    })),
    changed: outcomes[0] !== outcomes[1],
    limit:
      "Outcomes describe visits only. A recorded status visit cannot establish approval. No Jira changes applied.",
  };
}
