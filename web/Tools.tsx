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
export function Live({ issue: key }: { issue: string }) {
  const [dependencies, display] = useState<Dependency[]>([]);
  const [confirming, confirmWrite] = useState(false);
  const [message, show] = useState(""),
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
        const r = await invoke<Receipt>("protect", { key });
        record([r]);
        show("RaceGuard · " + key);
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
      <h2>Teamwork Graph · {key}</h2>
      <p>Find blockers and downstream work you can access.</p>
      <button disabled={busy} className="outline" onClick={() => action(false)}>
        Find dependencies
      </button>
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
      <hr />
      <h2>RaceGuard</h2>
      <p>
        For a follow-up, label the source <b>flowproof-ready</b> before review.
        An assignee other than the reporter must move it to Done. Restricted
        sources are blocked. Each source can create one Task per installation.
      </p>
      <button disabled={busy} onClick={() => action("history")}>
        Check history and reconcile
      </button>
      {confirming ? (
        <>
          <p>
            Create a Jira Task in the same project with summary “Follow up on{" "}
            {key}”? No description will be copied.
          </p>
          <button
            className="primary"
            disabled={busy}
            onClick={() => action(true)}
          >
            Confirm Jira creation
          </button>
          <button onClick={() => confirmWrite(false)}>Cancel</button>
        </>
      ) : (
        <button
          className="outline"
          disabled={busy}
          onClick={() => confirmWrite(true)}
        >
          Create protected follow-up
        </button>
      )}
      <p role="status">{message}</p>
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
