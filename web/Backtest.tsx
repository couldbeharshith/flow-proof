import { GateReplay } from "./GateReplay";
import { gateCase, validateCase, type GateCase } from "../src/gates";
import { useState } from "react";
import { backtest, compareStages, type Sample } from "../src/backtest";
import { invoke } from "./main";

export function Backtest() {
  const [project, edit] = useState(""),
    [sample, load] = useState<Sample>(),
    [stage, pick] = useState(""),
    [other, compare] = useState(""),
    [filter, filterBy] = useState(""),
    [busy, wait] = useState(false),
    [error, show] = useState("");
  const [replay, open] = useState<{
    data: GateCase;
    key?: string;
    names?: string[];
  }>();
  const [fileError, invalid] = useState(false);
  function view(value: NonNullable<typeof replay>) {
    open(value);
    invalid(false);
    requestAnimationFrame(() =>
      document
        .querySelector(".gateReplay")
        ?.scrollIntoView({ behavior: "smooth", block: "center" }),
    );
  }
  async function fetchSample() {
    wait(true);
    show("");
    load(undefined);
    pick("");
    compare("");
    filterBy("");
    open(undefined);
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
  const changes =
    sample && stage && other ? compareStages(sample, stage, other) : [];
  const next = sample && other ? backtest(sample, other) : [];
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
              compare("");
              filterBy("");
              open(undefined);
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
          <div className="gateChoice">
            <label>
              Required stage in history
              <select
                value={stage}
                onChange={(e) => {
                  pick(e.target.value);
                  compare("");
                  filterBy("");
                  open(undefined);
                }}
              >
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
              <label>
                Compare with
                <select
                  value={other}
                  onChange={(e) => {
                    compare(e.target.value);
                    filterBy("");
                    open(undefined);
                  }}
                >
                  <option value="">No comparison</option>
                  {sample.stages
                    .filter((s) => !s.done && s.id !== stage)
                    .map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                </select>
              </label>
            )}
          </div>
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
                <h2>
                  {count("Would hold")}
                  {other &&
                    " → " +
                      next.filter((r) => r.outcome === "Would hold")
                        .length}{" "}
                  would hold
                </h2>
                {other ? (
                  <div className="filters">
                    {[
                      "New hold",
                      "Released",
                      "Held by both",
                      "Visited both",
                      "Unavailable",
                      "Unverified",
                    ].map((name) => (
                      <button
                        key={name}
                        disabled={!changes.some((change) => change === name)}
                        aria-pressed={filter === name}
                        onClick={() => filterBy(filter === name ? "" : name)}
                      >
                        {name} · {changes.filter((c) => c === name).length}
                      </button>
                    ))}
                  </div>
                ) : (
                  <>
                    {count("Stage visited")} visited the stage ·{" "}
                    {count("Unavailable")} unavailable · {count("Unverified")}{" "}
                    unverified
                  </>
                )}
              </div>
              <p>
                Only the latest completion cycle counts. Unavailable stages do
                not apply to the current issue type. A visit cannot establish
                who approved. Gaps and histories over 100 changes stay
                unverified.
              </p>
              {rows.map(
                (row, i) =>
                  (!filter || changes[i] === filter) && (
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
                              (id) =>
                                sample.stages.find((s) => s.id === id)?.name,
                            )
                            .join(" → ")}
                      </span>
                      <b
                        title={
                          other
                            ? row.outcome + " → " + next[i].outcome
                            : row.outcome
                        }
                        className={
                          (
                            other
                              ? changes[i] === "New hold"
                              : row.outcome === "Would hold"
                          )
                            ? "bad"
                            : ""
                        }
                      >
                        {changes[i] ?? row.outcome}
                      </b>
                      {other &&
                        !["Unverified", "Unavailable"].includes(changes[i]) && (
                          <button
                            aria-label={"Replay this change for " + row.key}
                            onClick={() =>
                              view(gateCase(sample, i, stage, other))
                            }
                          >
                            Replay this change
                          </button>
                        )}
                    </div>
                  ),
              )}
              <small>
                Switch the stage to retest the same snapshot. No issue details
                enter the simulation library or Rovo.
              </small>
            </>
          )}
        </>
      )}
      {replay && (
        <GateReplay
          key={JSON.stringify(replay)}
          data={replay.data}
          issue={replay.key}
          names={replay.names}
          close={() => open(undefined)}
        />
      )}
      <label>
        Open anonymous regression
        <input
          type="file"
          accept=".json"
          onChange={async (e) => {
            const file = e.target.files?.[0];
            e.target.value = "";
            if (!file) return;
            try {
              if (file.size > 4096) throw Error();
              view({ data: validateCase(JSON.parse(await file.text())) });
            } catch {
              open(undefined);
              invalid(true);
            }
          }}
        />
      </label>
      {fileError && (
        <p role="alert">Choose a valid FlowProof gate regression file.</p>
      )}
    </section>
  );
}
