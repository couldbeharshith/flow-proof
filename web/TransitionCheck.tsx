import { useState } from "react";
import { matchTransition, type Workflow } from "../src/model";
import { invoke } from "./main";
export function TransitionCheck({
  issue,
  ids,
}: {
  issue: string;
  ids: string[];
}) {
  const [result, set] = useState<{ workflow: Workflow; type: string }>();
  const [busy, wait] = useState(false),
    [error, fail] = useState(false);
  const matches = result && matchTransition(result.workflow, ids);
  async function lookup() {
    if (result) {
      set(undefined);
      return;
    }
    wait(true);
    fail(false);
    try {
      set(
        await invoke<{ workflow: Workflow; type: string }>("transition", {
          key: issue,
        }),
      );
    } catch {
      fail(true);
    } finally {
      wait(false);
    }
  }
  return (
    <>
      <button
        className="outline"
        disabled={busy}
        aria-expanded={!!result}
        onClick={lookup}
      >
        {busy
          ? "Checking Jira…"
          : result
            ? "Hide configuration"
            : "Inspect this transition"}
      </button>
      {error && (
        <div role="alert" className="mapping">
          Unverified · Could not resolve the current workflow for {issue}. Check
          Jira configuration access and workflow scheme availability.
        </div>
      )}
      {result && (
        <div className="mapping" role="status">
          <small>
            {issue} · Current {result.type} workflow · {result.workflow.name}
          </small>
          <h3>
            {!matches
              ? "Status mapping unverified"
              : matches.length === 0
                ? "No current match"
                : matches.length === 1
                  ? "One matching transition"
                  : matches.length + " possible transitions"}
          </h3>
          {matches?.map((edge, i) => (
            <div key={i}>
              <b>
                {edge.name}
                {edge.transitionId ? " · #" + edge.transitionId : ""} ·{" "}
                {edge.from === "*" ? "Any status" : "Direct transition"}
              </b>
              <p>
                {edge.from === "*"
                  ? "Check exceptions before restricting this transition. It also applies from other statuses."
                  : "Check whether a review is required on this direct route."}
              </p>
              {!!edge.checks?.length && (
                <p>Unverified checks · {edge.checks.join(", ")}</p>
              )}
            </div>
          ))}
          <small>
            Current structure only. Workflow assignments and rules may have
            changed. The recorded path does not identify the transition used.
            Permissions, conditions and validators remain unverified.
          </small>
        </div>
      )}
    </>
  );
}
