import { TransitionCheck } from "./TransitionCheck";
import { GateReplay } from "./GateReplay";
import { gateCase, validateCase, type GateCase } from "../src/gates";
import { useState, useEffect } from "react";
import {
  backtest,
  compareStages,
  completionEdges,
  type Sample,
} from "../src/backtest";
import { invoke } from "./main";

export function Backtest({ inspect }: { inspect: (key: string) => void }) {
  const [options, list] = useState<{ key: string; name: string }[]>([]);
  const [loading, searching] = useState(false);
  const [project, edit] = useState(""),
    [sample, load] = useState<Sample>(),
    [stage, pick] = useState(""),
    [other, compare] = useState(""),
    [filter, filterBy] = useState(""),
    [busy, wait] = useState(false),
    [error, show] = useState("");
  useEffect(() => {
    let active = true;
    const timer = setTimeout(async () => {
      searching(true);
      try {
        const values = await invoke<{ key: string; name: string }[]>(
          "projects",
          { query: project },
        );
        if (active) list(values);
      } catch {
        if (active) list([]);
      } finally {
        if (active) searching(false);
      }
    }, 280);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [project]);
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
  const edges = sample && other ? completionEdges(sample, stage, other) : [];
  const comparable = changes.filter(
    (c) => c !== "Unavailable" && c !== "Unverified",
  ).length;
  const count = (name: string) => rows.filter((r) => r.outcome === name).length;
  return (
    <>
      <h1>Review completed work</h1>
      <p className="intro">
        Find work that reached Done without passing through a required stage.
      </p>
      <section className="backtest">
        <h2>Project history</h2>
        <p>
          Choose a project to inspect up to ten of its most recently updated
          Done items visible to you.
        </p>
        <div className="runActions">
          <label>
            Project key
            <input
              value={project}
              disabled={busy}
              placeholder="Search by project key"
              list="project-keys"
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
          <datalist id="project-keys">
            {options.map((o) => (
              <option key={o.key} value={o.key}>
                {o.name}
              </option>
            ))}
          </datalist>
          <button
            className="primary"
            onClick={fetchSample}
            disabled={busy || !project.trim()}
          >
            {busy ? "Reading status history…" : "Read completed work"}
          </button>
        </div>
        {!sample && !busy && (
          <div className="projectList">
            {options.slice(0, 6).map((o) => (
              <button
                key={o.key}
                onClick={() => {
                  edit(o.key);
                  show("");
                }}
              >
                <b>{o.key}</b>
                {o.name}
              </button>
            ))}
            {loading && <small>Reading projects…</small>}
          </div>
        )}
        {error && <p role="alert">{error}</p>}
        {sample && (
          <>
            <div className="gateChoice">
              <label>
                First requirement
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
                  data-status={
                    count("Stage missing") ? "Blocked" : "Unverified"
                  }
                  aria-live="polite"
                >
                  <small>
                    {project} · {rows.length} visible Jira items · Read only
                  </small>
                  <h2>
                    {other
                      ? changes.filter(
                          (c) => c === "Missing first" || c === "Missing both",
                        ).length
                      : count("Stage missing")}
                    {other &&
                      " → " +
                        changes.filter(
                          (c) => c === "Missing second" || c === "Missing both",
                        ).length}{" "}
                    missing the stage
                    {other && " · " + comparable + " comparable"}
                  </h2>
                  {other ? (
                    <div className="filters">
                      {[
                        "Missing second",
                        "Missing first",
                        "Missing both",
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
                {edges.length > 0 && (
                  <section className="edges">
                    <h3>Where to check first</h3>
                    <p>
                      Transitions into Done ranked by missing visits to{" "}
                      {sample.stages.find((s) => s.id === other)?.name}. Check
                      the transition rules before changing a route used by
                      reviewed work.
                    </p>
                    {edges.map((edge) => (
                      <div className="edge" key={JSON.stringify(edge.ids)}>
                        <b>
                          {edge.ids
                            .map(
                              (id) =>
                                sample.stages.find((s) => s.id === id)?.name,
                            )
                            .join(" → ")}
                        </b>
                        <div>
                          <meter
                            aria-label="Missing stage"
                            min={0}
                            max={edge.total}
                            value={edge.missing}
                          />{" "}
                          {edge.missing} of {edge.total} missing
                        </div>
                        <button
                          onClick={() =>
                            view(gateCase(sample, edge.index, stage, other))
                          }
                        >
                          Replay {sample.rows[edge.index].key}
                        </button>
                        {edge.control !== undefined && (
                          <button
                            onClick={() =>
                              view(
                                gateCase(sample, edge.control!, stage, other),
                              )
                            }
                          >
                            Compare visited path
                          </button>
                        )}
                        <TransitionCheck
                          key={[project, stage, other, edge.index].join(":")}
                          issue={sample.rows[edge.index].key}
                          ids={edge.ids}
                        />
                      </div>
                    ))}
                  </section>
                )}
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
                                ? changes[i] === "Missing second"
                                : row.outcome === "Stage missing"
                            )
                              ? "bad"
                              : ""
                          }
                        >
                          {changes[i] ?? row.outcome}
                        </b>
                        <button onClick={() => inspect(row.key)}>
                          Inspect
                        </button>
                        {other &&
                          !["Unverified", "Unavailable"].includes(
                            changes[i],
                          ) && (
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
                  Switch stages to compare the same work. Only numbered paths
                  can be shared with Rovo.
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
            inspect={inspect}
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
    </>
  );
}
