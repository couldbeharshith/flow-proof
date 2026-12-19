import { useState } from "react";
import { ArrowRight, GitBranch } from "lucide-react";
import { inspect, type Workflow } from "../src/model";
import { automation, paths, type Plan } from "../src/import";
import { invoke } from "./main";
export function Studio({ apply }: { apply: (p: Plan | undefined) => void }) {
  const [workflow, load] = useState<Workflow>(),
    [review, pick] = useState(""),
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
        load(await invoke<Workflow>("workflow", { name: name.trim() }));
      }
    } catch (e) {
      show(String(e));
    } finally {
      wait(false);
    }
  }
  const routes = workflow ? paths(workflow, review) : [];
  const unknown = [
    "Transition conditions and validators",
    "Reviewer identity and delivery order",
    ...(rules?.unknown ?? ["Assumed task creation and external copy"]),
  ];
  return (
    <section>
      <h2>Workflow paths</h2>
      <p>
        Load a Jira workflow and map its review step. The simulator explores the
        shortest route with and without review for each completion status.
      </p>
      <button className="outline" disabled={busy} onClick={() => request(true)}>
        Browse Jira workflows
      </button>
      <label>
        Workflow name
        {list.length ? (
          <select value={name} onChange={(e) => set(e.target.value)}>
            <option value="">Choose workflow</option>
            {list.map((n) => (
              <option key={n}>{n}</option>
            ))}
          </select>
        ) : (
          <input value={name} onChange={(e) => set(e.target.value)} />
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
            <select value={review} onChange={(e) => pick(e.target.value)}>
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
      {rules && (
        <p>
          {rules.names.join(", ")} ·{" "}
          {rules.create ? "Creates tasks" : "No supported creation"} ·{" "}
          {rules.copy ? "Copies description" : "No supported description copy"}
        </p>
      )}
      <p>Unverified · {unknown.join(" · ")}</p>
      <button
        className="primary"
        disabled={
          !routes.length ||
          !review ||
          (!rules?.create && !rules?.copy && !!rules)
        }
        onClick={() =>
          apply({
            name: workflow!.name,
            paths: routes,
            unknown,
            create: rules?.create ?? true,
            copy: rules?.copy ?? true,
          })
        }
      >
        <GitBranch />
        Run imported paths
      </button>
      <button onClick={() => apply(undefined)}>
        Restore fictional workflow
      </button>
    </section>
  );
}
