import { useState } from "react";
import { backtest, type Sample } from "../src/backtest";
import { invoke } from "./main";

export function Backtest() {
  const [project, edit] = useState(""),
    [sample, load] = useState<Sample>(),
    [stage, pick] = useState(""),
    [busy, wait] = useState(false),
    [error, show] = useState("");
  async function fetchSample() {
    wait(true);
    show("");
    load(undefined);
    pick("");
    try {
      const data = await invoke<Sample>("backtest", { project });
      if (!data.rows.length)
        show(
          "No visible completed work. Check the project or your browse permissions.",
        );
      else if (!data.stages.some((s) => !s.done))
        show("No eligible review stages in this project.");
      else load(data);
    } catch {
      show(
        "Could not read this Jira project. Check the key and your access, then retry.",
      );
    } finally {
      wait(false);
    }
  }
  const rows = sample && stage ? backtest(sample, stage) : [];
  const count = (name: string) => rows.filter((r) => r.outcome === name).length;
  return (
    <section className="backtest">
      <h2>Test a gate against Jira history</h2>
      <p>
        Would completed work have reached Done if every item needed a review
        stage? Read up to ten recently updated Done items visible to you across
        this project.
      </p>
      <div className="runActions">
        <label>
          Project key
          <input
            value={project}
            disabled={busy}
            placeholder="PAY"
            onChange={(e) => {
              edit(e.target.value.toUpperCase());
              load(undefined);
              show("");
              pick("");
            }}
          />
        </label>
        <button
          className="outline"
          onClick={fetchSample}
          disabled={busy || !project.trim()}
        >
          {busy ? "Reading status history…" : "Read completed work"}
        </button>
      </div>
      {error && <p role="alert">{error}</p>}
      {sample && (
        <>
          <label>
            Required stage in history
            <select value={stage} onChange={(e) => pick(e.target.value)}>
              <option value="">Choose a status</option>
              {sample.stages
                .filter((s) => !s.done)
                .map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
            </select>
          </label>
          {stage && (
            <>
              <div
                className="decision"
                data-status={count("Would hold") ? "Blocked" : "Unverified"}
                aria-live="polite"
              >
                <small>
                  {project} · {rows.length} visible Jira items · Read only
                </small>
                <h2>{count("Would hold")} would hold</h2>
                {count("Stage visited")} visited the stage ·{" "}
                {count("Unverified")} unverified
              </div>
              <p>
                Only the latest completion cycle counts. A visit cannot
                establish who approved. Gaps and histories over 100 changes stay
                unverified.
              </p>
              {rows.map((row) => (
                <div key={row.key} className="observedRoute">
                  <button
                    onClick={async () => {
                      const { router } = await import("@forge/bridge");
                      await router.open("/browse/" + row.key);
                    }}
                  >
                    {row.key}
                  </button>
                  <span>
                    {row.gap ??
                      row.path
                        .slice(row.start)
                        .map(
                          (id) => sample.stages.find((s) => s.id === id)?.name,
                        )
                        .join(" → ")}
                  </span>
                  <b className={row.outcome === "Would hold" ? "bad" : ""}>
                    {row.outcome}
                  </b>
                </div>
              ))}
              <small>
                Switch the stage to retest the same snapshot. No issue details
                enter the simulation library or Rovo.
              </small>
            </>
          )}
        </>
      )}
    </section>
  );
}
