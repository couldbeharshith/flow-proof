import { useState } from "react";
import type { Workflow } from "../src/model";
import type { Sample } from "../src/backtest";
import { rehearse } from "../src/rehearsal";
import { invoke } from "./main";
import "./rehearsal.css";

export function Rehearsal({
  workflow,
  review,
}: {
  workflow: Workflow;
  review: string;
}) {
  const [project, set] = useState(""),
    [busy, wait] = useState(false),
    [message, show] = useState(""),
    [result, save] = useState<ReturnType<typeof rehearse>>();
  async function check() {
    wait(true);
    show("");
    save(undefined);
    try {
      const sample = await invoke<Sample>("backtest", { project });
      if (!sample.rows.length)
        show("No visible completed items in this project.");
      else save(rehearse(sample, workflow, review));
    } catch {
      show(
        "Couldn’t read completions. Check the project key and your Jira access.",
      );
    } finally {
      wait(false);
    }
  }
  const blocked =
    result?.filter((r) => r.outcome === "Would block").length ?? 0;
  const retained = result?.filter((r) => r.outcome === "Retained").length ?? 0;
  const unknown = (result?.length ?? 0) - blocked - retained;
  const report = [
    "FlowProof · Final review requirement",
    "Proposal: require the selected review stage immediately before completion.",
    blocked +
      " completion steps would be blocked, " +
      retained +
      " retained, " +
      unknown +
      " unverified.",
    "Scope: latest completion of up to ten recently updated Done items. Only matching final transitions were compared. Workflow assignment, permissions and approvals are unverified.",
    "Next: " +
      (blocked
        ? "Check blocked routes with the project owner before assignment."
        : "Verify permissions and any unmapped steps before assignment."),
  ].join("\n");
  return (
    <details className="rehearsal">
      <summary>Would this restriction block recent work?</summary>
      <p>
        Compare the last step into Done on up to 10 recently updated Jira items.
        Only matching transitions count. Workflow assignment and approval stay
        unverified.
      </p>
      <div className="checkRecent">
        <label>
          Project key
          <input
            value={project}
            disabled={busy}
            maxLength={10}
            onChange={(e) => {
              set(e.target.value.toUpperCase());
              save(undefined);
              show("");
            }}
          />
        </label>
        <button
          className="outline"
          type="button"
          disabled={busy || !project.trim()}
          onClick={check}
        >
          {busy ? "Reading Jira…" : "Check completions"}
        </button>
      </div>
      <div role="status">
        {message}
        {result && (
          <>
            <strong>
              {blocked} blocked by proposal · {retained} retained · {unknown}{" "}
              unverified
            </strong>
            {result.map((r) => (
              <div className="recentEdge" key={r.key}>
                <b>{r.key}</b>
                <span>{r.edge}</span>
                <b
                  className={
                    r.outcome === "Would block"
                      ? "bad"
                      : r.outcome === "Retained"
                        ? "good"
                        : ""
                  }
                >
                  {r.outcome}
                </b>
              </div>
            ))}
            <a
              download="FlowProof-review.txt"
              href={
                "data:text/plain;charset=utf-8," + encodeURIComponent(report)
              }
            >
              Download review note without identifiers
            </a>
          </>
        )}
      </div>
    </details>
  );
}
