import { useState } from "react";
import { invoke } from "./main";
type Receipt = { state: string; key?: string; at?: number };
type Dependency = {
  key: string;
  relation: string;
  via?: string;
  status: string;
  owner: string;
  project: string;
  complete: boolean;
};
function quantity(n: number, name: string) {
  return n + " " + name + (n === 1 ? "" : "s");
}
export function Live() {
  const [dependencies, display] = useState<Dependency[]>([]);
  const [defer, setDefer] = useState(false);
  const [project, changeProject] = useState(""),
    [restricted, restrict] = useState(false);
  const [confirming, confirmWrite] = useState(false);
  const [key, set] = useState(""),
    [message, show] = useState(""),
    [receipts, record] = useState<Receipt[]>([]),
    [busy, wait] = useState(false);
  async function action(write: boolean | "history") {
    confirmWrite(false);
    wait(true);
    display([]);
    show("Connecting to Jira…");
    record([]);
    try {
      if (write === "history") {
        const results = await invoke<Receipt[]>("history", { key });
        record(results);
        show(
          results.length
            ? "Operation and recent attempts · " + key
            : "No recorded attempts.",
        );
      } else if (write) {
        const results = await Promise.allSettled(
          Array.from({ length: 5 }, () =>
            invoke<Receipt>("protect", { key, defer }),
          ),
        );
        record(
          results.map((r) =>
            r.status === "fulfilled"
              ? r.value
              : {
                  state: String(r.reason).replace(
                    /^.*invoking the function - /,
                    "",
                  ),
                },
          ),
        );
        show("Five attempts · " + key);
      } else {
        const items = await invoke<Dependency[]>("graph", { key });
        display(items);
        const open = items.filter(
          (i) => i.relation === "Blocked by" && !i.complete,
        ).length;
        show(
          items.length
            ? "Teamwork Graph · " + open + " open blockers in visible results"
            : "No related items returned. Indexing and access may limit results.",
        );
      }
    } catch (e) {
      show(String(e));
    } finally {
      wait(false);
    }
  }
  return (
    <section>
      <h2>Live Jira activity</h2>
      <small>Protected writes use the fictional payment action only.</small>
      <details>
        <summary>Prepare a fictional Jira request</summary>
        <p>
          FlowProof will report a new Task assigned to you. Open the issue and
          move it to Done after review.
        </p>
        <label>
          Project key
          <input
            value={project}
            onChange={(e) => changeProject(e.target.value.trim().toUpperCase())}
          />
        </label>
        <label>
          <input
            type="checkbox"
            checked={restricted}
            onChange={(e) => restrict(e.target.checked)}
          />
          Restrict disclosure
        </label>
        <button
          disabled={busy || !project}
          className="outline"
          onClick={async () => {
            wait(true);
            confirmWrite(false);
            show("Creating a Jira request…");
            record([]);
            try {
              const source = await invoke<string>("sampleRequest", {
                project,
                restricted,
              });
              set(source);
              record([{ key: source, state: "Review required" }]);
              show("Created " + source + ". Open it and move it to Done.");
            } catch (e) {
              show(String(e));
            } finally {
              wait(false);
            }
          }}
        >
          Create live review request
        </button>
      </details>
      <p>
        Label a fictional issue flowproof-demo and have an assignee other than
        the reporter move it to Done. The flowproof-restricted label blocks
        creation. No source description is copied.
      </p>
      <label>
        Source issue
        <input
          value={key}
          placeholder="PAY-123"
          disabled={busy}
          onChange={(e) => {
            confirmWrite(false);
            display([]);
            set(e.target.value.toUpperCase());
            record([]);
            show("");
          }}
        />
      </label>
      <button
        disabled={busy || !key}
        className="outline"
        onClick={() => action(false)}
      >
        Find blockers in Teamwork Graph
      </button>
      <button disabled={busy || !key} onClick={() => action("history")}>
        Check history and reconcile
      </button>
      {confirming ? (
        <>
          <label>
            <input
              type="checkbox"
              checked={defer}
              onChange={(e) => setDefer(e.target.checked)}
            />
            Defer confirmation to exercise recovery
          </label>
          {defer && (
            <p>
              Jira will still create the task. Use history to recover its key
              without resending the request.
            </p>
          )}
          <p>
            Send five live attempts to create one demo Task in the source
            project for {key}?
          </p>
          <button className="primary" onClick={() => action(true)}>
            Confirm Jira creation
          </button>
          <button onClick={() => confirmWrite(false)}>Cancel</button>
        </>
      ) : (
        <button disabled={busy || !key} onClick={() => confirmWrite(true)}>
          Create protected demo task
        </button>
      )}
      <p aria-live="polite">{message}</p>
      {!!dependencies.length && (
        <div className="blast">
          <h3>Downstream impact</h3>
          <p>
            {quantity(
              dependencies.filter((i) => i.relation === "Blocks" && !i.complete)
                .length,
              "open dependent item",
            )}{" "}
            ·{" "}
            {quantity(
              new Set(dependencies.map((i) => i.project)).size,
              "visible project",
            )}{" "}
            ·{" "}
            {quantity(
              new Set(
                dependencies
                  .filter((i) => i.owner !== "Unassigned")
                  .map((i) => i.owner),
              ).size,
              "named owner",
            )}
          </p>
          <small>
            Graph neighbors plus up to 15 second-hop Jira dependents. Missing
            items and indexing delays can hide dependencies.
          </small>
        </div>
      )}
      {dependencies.map((item) => (
        <div className="dependency" key={item.key}>
          <small>
            {key} → {item.via && item.via + " → "}
            {item.relation} · {item.project}
          </small>
          <button
            onClick={async () => {
              const { router } = await import("@forge/bridge");
              await router.open("/browse/" + item.key);
            }}
          >
            {item.key} · {item.status}
          </button>
          <span>{item.owner}</span>
        </div>
      ))}
      {message.startsWith("Five attempts") && (
        <div className="attempts">
          {[
            "Created",
            "Suppressed",
            "Blocked",
            "Unverified",
            "Confirmation deferred",
            "Uncertain",
            "Failed",
          ].map((s) => {
            const total = receipts.filter((r) => r.state.startsWith(s)).length;
            return total > 0 ? (
              <b key={s}>
                {total} {s.toLowerCase()}
              </b>
            ) : null;
          })}
        </div>
      )}
      {receipts.map((r, i) => (
        <div key={i} className="attempt">
          {r.at ? new Date(r.at).toLocaleString() : i + 1} · {r.state}
          {r.key && (
            <button
              onClick={async () => {
                const { router } = await import("@forge/bridge");
                router.open("/browse/" + r.key);
              }}
            >
              {r.key}
            </button>
          )}
        </div>
      ))}
    </section>
  );
}
