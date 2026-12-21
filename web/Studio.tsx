import { Rehearsal } from "./Rehearsal";
import { useState } from "react";
import { ArrowRight } from "lucide-react";
import { requireFinalReview, inspect, type Workflow } from "../src/model";
import { automation, paths } from "../src/import";
import { invoke } from "./main";
export function Studio({
  initial,
  apply,
}: {
  initial?: { workflow: Workflow; review: string };
  apply: (plan: import("../src/import").Plan) => void;
}) {
  const [workflow, load] = useState<Workflow | undefined>(initial?.workflow),
    [review, pick] = useState(initial?.review ?? ""),
    [error, show] = useState(""),
    [name, set] = useState(""),
    [list, options] = useState<string[]>([]),
    [rules, parse] = useState<ReturnType<typeof automation>>(),
    [busy, wait] = useState(false);
  async function request(all: boolean) {
    wait(true);
    show("");
    try {
      if (all) {
        const names = await invoke<string[]>("workflows", {});
        options(names);
        if (!names.length)
          show("No visible workflows. Check your Jira permissions.");
      } else {
        load(undefined);
        pick("");
        toggle(false);
        load(await invoke<Workflow>("workflow", { name: name.trim() }));
      }
    } catch (e) {
      show(String(e));
    } finally {
      wait(false);
    }
  }
  const [create, task] = useState(false),
    [copy, send] = useState(false);
  const [rule, selectRule] = useState(-1);
  const effect = rules?.effects[rule] ?? rules;
  const [restrict, toggle] = useState(false);
  const original = workflow ? paths(workflow, review) : [];
  const candidate =
    workflow && review && restrict
      ? requireFinalReview(workflow, review)
      : undefined;
  const routes = candidate ? paths(candidate, review) : original;
  const skipped = (routes: typeof original) =>
    routes.filter((p) => !p.reviewed).length;
  const lost = original.filter(
    (p) =>
      p.reviewed &&
      !routes.some(
        (r) =>
          r.reviewed && JSON.stringify(r.names) === JSON.stringify(p.names),
      ),
  );

  const unknown = [
    "Transition conditions and validators",
    "Reviewer identity and delivery order",
    ...(candidate ? ["Proposed transition restriction only"] : []),
    ...(rules?.unknown ?? ["No automation export supplied"]),
  ];
  return (
    <section className="workflowImport">
      <h2>Workflow paths</h2>
      <p>
        Load a Jira workflow and map its review step. Inspect the shortest route
        with and without review for each completion status.
      </p>
      <button className="outline" disabled={busy} onClick={() => request(true)}>
        Browse Jira workflows
      </button>
      <label>
        Workflow name
        {list.length ? (
          <select
            value={name}
            onChange={(e) => {
              load(undefined);
              pick("");
              toggle(false);
              set(e.target.value);
            }}
          >
            <option value="">Choose workflow</option>
            {list.map((n) => (
              <option key={n}>{n}</option>
            ))}
          </select>
        ) : (
          <input
            value={name}
            onChange={(e) => {
              load(undefined);
              pick("");
              toggle(false);
              set(e.target.value);
            }}
          />
        )}
      </label>
      <button
        className="outline"
        disabled={busy || !name.trim()}
        onClick={() => request(false)}
      >
        Import workflow
      </button>
      {busy && <p>Reading Jira…</p>}
      {error && <p role="alert">{error}</p>}
      {workflow && (
        <>
          <h3>{workflow.name}</h3>
          {inspect(workflow).map((t) => (
            <p key={t}>{t}</p>
          ))}
          <label>
            Required approval status
            <select
              value={review}
              onChange={(e) => {
                pick(e.target.value);
                toggle(false);
              }}
            >
              <option value="">Choose a status</option>
              {workflow.nodes
                .filter((n) => !n.done)
                .map((n) => (
                  <option key={n.id} value={n.id}>
                    {n.name}
                  </option>
                ))}
            </select>
          </label>
          {review && (
            <div className="transitionDraft">
              <h3>Test a transition change</h3>
              <label>
                <input
                  type="checkbox"
                  checked={restrict}
                  onChange={(e) => toggle(e.target.checked)}
                />
                Only allow entry into Done directly from{" "}
                {workflow.nodes.find((n) => n.id === review)?.name}
              </label>
              <p>
                Preview only. Initial and Done-to-Done transitions stay
                unchanged.
              </p>
              {candidate && (
                <div role="status">
                  <b>
                    {skipped(original)} → {skipped(routes)} potential bypass
                    paths
                  </b>
                  <p>
                    {original.length} current routes · {routes.length} proposed
                    routes · {lost.length} sampled reviewed routes missing from
                    the proposal
                  </p>
                  {lost.map((p, i) => (
                    <p className="bad" key={i}>
                      Check lost route · {p.names.join(" → ")}
                    </p>
                  ))}
                  {inspect(candidate)
                    .filter((t) => !inspect(workflow).includes(t))
                    .map((t) => (
                      <p key={t}>{t}</p>
                    ))}
                </div>
              )}
              {candidate && (
                <Rehearsal key={review} workflow={workflow} review={review} />
              )}
            </div>
          )}
          {review && (
            <p>
              Bounded search · up to four routes per status and review state.
              Repeated statuses, long paths and additional branches remain
              unverified.
            </p>
          )}
          {review &&
            routes.map((p, i) => (
              <div className="route" key={i}>
                <small className={p.reviewed ? "good" : "bad"}>
                  {p.reviewed ? "Review on path" : "Potential bypass"}
                </small>
                {p.names.map((n, j) => (
                  <span key={j}>
                    {j > 0 && <ArrowRight />}
                    <b>{n}</b>
                  </span>
                ))}
              </div>
            ))}
          {!routes.length && (
            <p>
              No completion path was found. Verify the initial and Done
              statuses.
            </p>
          )}
          <details>
            <summary>{workflow.edges.length} observed transitions</summary>
            {workflow.edges.map((edge, i) => {
              const name = (key: string) =>
                workflow.nodes.find((n) => n.id === key)?.name ??
                (key === "*" ? "Any status" : key);
              return (
                <p key={i}>
                  {name(edge.from)} → {name(edge.to)} · {edge.name}
                  {!!edge.checks?.length && (
                    <small> · Unverified · {edge.checks.join(" · ")}</small>
                  )}
                </p>
              );
            })}
          </details>
        </>
      )}
      <label>
        Optional Jira automation export
        <input
          type="file"
          accept=".json"
          onChange={async (e) => {
            const file = e.target.files?.[0];
            parse(undefined);
            selectRule(-1);
            show("");
            if (!file) return;
            try {
              if (file.size > 5000000) throw Error("Choose a file under 5 MB.");
              parse(automation(JSON.parse(await file.text())));
            } catch (error) {
              show(String(error));
            }
          }}
        />
      </label>
      {rules && effect && (
        <>
          <label>
            Automation scope
            <select value={rule} onChange={(e) => selectRule(+e.target.value)}>
              <option value={-1}>Combined possible effects</option>
              {rules.effects.map((item, i) => (
                <option key={i} value={i}>
                  {item.name}
                </option>
              ))}
            </select>
          </label>
          <p>
            {rules.names.join(", ")} ·{" "}
            {effect.create ? "Creates tasks" : "No supported creation"} ·{" "}
            {effect.copy
              ? "Copies description"
              : "No supported description copy"}
          </p>
        </>
      )}
      <p>Unverified · {unknown.join(" · ")}</p>
      {workflow && review && routes.length > 0 && (
        <>
          {!effect && (
            <>
              <h3>Proposed automation effects</h3>
              <p>
                Choose the actions to test when no rules have been imported.
                Unchecked actions are excluded.
              </p>
              <label>
                <input
                  type="checkbox"
                  checked={create}
                  onChange={(e) => task(e.target.checked)}
                />
                Create a task
              </label>
              <label>
                <input
                  type="checkbox"
                  checked={copy}
                  onChange={(e) => send(e.target.checked)}
                />
                Copy the description to another audience
              </label>
            </>
          )}
          <button
            className="primary"
            onClick={() =>
              apply({
                name: workflow.name + (candidate ? " · Proposed" : ""),
                paths: routes,
                controls: 2,
                source:
                  !candidate && workflow.origin
                    ? {
                        ...workflow.origin,
                        review:
                          workflow.nodes.find((n) => n.id === review)
                            ?.statusId ?? "",
                      }
                    : undefined,
                unknown,
                create: effect?.create ?? create,
                copy: effect?.copy ?? copy,
              })
            }
          >
            {candidate ? "Test proposed paths" : "Test these paths"}{" "}
            <ArrowRight />
          </button>
        </>
      )}
    </section>
  );
}
