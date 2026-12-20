import { useState } from "react";
import { gateAt, type GateCase } from "../src/gates";

export function GateReplay({
  data,
  names,
  issue,
  close,
  inspect,
}: {
  data: GateCase;
  names?: string[];
  issue?: string;
  close: () => void;
  inspect: (key: string) => void;
}) {
  const [error, show] = useState("");
  const [pos, seek] = useState(data.completion);
  const label = (i: number) => names?.[i - 1] ?? "Stage " + i;
  const lanes = gateAt(data, pos);
  const end = gateAt(data, data.completion);
  return (
    <div className="gateReplay">
      <div className="bar">
        <h3>Time Travel · {issue ?? "Anonymous regression"}</h3>
        <button onClick={close}>Close replay</button>
      </div>
      <small>
        {issue
          ? "Recorded status history · review requirements"
          : "Local file · unverified origin"}{" "}
        · No actors or automation inferred
      </small>
      <div className="stageVisits">
        {data.path.map((id, i) => (
          <button
            key={i}
            aria-current={pos === i ? "step" : undefined}
            onClick={() => seek(i)}
          >
            {i + 1} · {label(id)}
            {i === data.completion && label(id).toLowerCase() !== "done"
              ? " (Done)"
              : ""}
          </button>
        ))}
      </div>
      <div className="gateChoice" aria-live="polite">
        {data.gates.map((id, i) => (
          <div className="gateLane" key={id} data-state={lanes[i]}>
            <small>
              {i ? "Candidate" : "Baseline"} · Require {label(id)}
            </small>
            <h3>
              {lanes[i] === "Completed"
                ? "Stage satisfied"
                : lanes[i] === "Held"
                  ? "Stage missing"
                  : lanes[i]}
            </h3>
            {lanes[i] === "Held"
              ? "Missing " + label(id) + " before completion"
              : lanes[i] === "Waiting"
                ? "Required stage not yet visited"
                : "Visited at event " + (data.path.indexOf(id) + 1)}
          </div>
        ))}
      </div>
      <p>
        {end[0] === end[1]
          ? "Both requirements give the same result at completion."
          : "Requirements differ at completion event " +
            (data.completion + 1) +
            "."}{" "}
        A visit cannot establish approval.
      </p>
      {issue && (
        <button className="outline" onClick={() => inspect(issue)}>
          Inspect {issue}
        </button>
      )}
      <button
        className="outline"
        onClick={() => {
          const link = document.createElement("a");
          link.download = "flowproof-gates.json";
          link.href = URL.createObjectURL(
            new Blob([JSON.stringify(data)], { type: "application/json" }),
          );
          link.click();
          setTimeout(() => URL.revokeObjectURL(link.href), 1000);
        }}
      >
        Save anonymous regression
      </button>
      <button
        className="primary"
        onClick={async () => {
          try {
            const { rovo } = await import("@forge/bridge");
            await rovo.open({
              type: "forge",
              agentName: "FlowProof Investigator",
              agentKey: "investigator",
              prompt:
                "Use replay-failure with this evidence. In under 65 words cite the recorded events, identify the missing stage, and explain why I should check the completion author. Do not suggest edits or infer approvals. " +
                JSON.stringify(data),
            });
            show("");
          } catch {
            show(
              "Open FlowProof Investigator in Rovo and provide the numbered regression file.",
            );
          }
        }}
      >
        Ask Rovo about this path
      </button>
      {error && <p role="alert">{error}</p>}
      <small>Rovo receives only numbered stages and gate choices. </small>
      <small>
        Downloads only stage numbers, completion position and gate choices.
        Review the sequence before sharing.
      </small>
    </div>
  );
}
